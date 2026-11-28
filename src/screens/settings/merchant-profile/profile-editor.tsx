import RequestError from "@/components/common/request-error";
import {
  Button,
  Label,
  Typography,
  Input,
  Textarea,
  useToast,
  Card,
  Frame,
  Switch,
  SelectionMode,
  Chip,
  SearchBar,
} from "panelui-native";
import { useCSSVariable } from "uniwind";
import { getErrorMessage, isApiError } from "@/api/api-error";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { useLocalizedNumberInput } from "@/hooks/use-localized-number-input";
import {
  useMerchantProfile,
  useMerchantProfileOptions,
  useUploadMerchantCover,
  useUploadMerchantLogo,
  useUpdateMerchantProfile,
} from "@/hooks/db/use-merchant-profile";
import type { Translate } from "@/locales";
import { type MerchantProfileFormValues } from "@/schemas/merchant-profile";
import { useTranslation } from "@/stores/use-locale";
import { merchantProfileSectionResolver } from "@/schemas/merchant-profile-section";
import {
  merchantProfileFields,
  merchantProfileRequest,
  type MerchantProfileSection,
} from "@/utils/merchant-profile";
import { useAuth } from "@/stores/use-auth";
import React from "react";
import {
  Controller,
  useController,
  useForm,
  useWatch,
  useFormState,
  type Control,
  type FieldErrors,
  type UseFormSetError,
} from "react-hook-form";
import { Alert as NativeAlert, Platform, Pressable, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { usePreventRemove, Stack } from "expo-router";
import ProfileSkeleton, { CategoryFieldsSkeleton } from "./profile-skeleton";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { MerchantImageAsset } from "@/api/endpoints/merchant";
import { StyledImage as Image } from "@/components/common/styled-image";
import { File as ExpoFile } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

const MERCHANT_IMAGE_MAX_EDGE = 1600;
const MERCHANT_IMAGE_QUALITY = 0.82;
const MERCHANT_IMAGE_MAX_BYTES = 4 * 1024 * 1024;

type ImageKind = "logo" | "cover";

async function optimizeMerchantImage(
  asset: ImagePicker.ImagePickerAsset,
  kind: ImageKind,
  t: Translate
): Promise<MerchantImageAsset> {
  const context = ImageManipulator.manipulate(asset.uri);
  const scale = Math.min(1, MERCHANT_IMAGE_MAX_EDGE / Math.max(asset.width, asset.height));

  if (scale < 1) {
    context.resize({
      width: Math.round(asset.width * scale),
      height: Math.round(asset.height * scale),
    });
  }

  const renderedImage = await context.renderAsync();
  const optimizedImage = await renderedImage.saveAsync({
    compress: MERCHANT_IMAGE_QUALITY,
    format: SaveFormat.JPEG,
  });

  let size: number;
  if (Platform.OS === "web") {
    const response = await fetch(optimizedImage.uri);
    if (!response.ok)
      throw new Error(t("productForm.imageReadFailed", { status: response.status }));
    size = (await response.blob()).size;
  } else {
    size = new ExpoFile(optimizedImage.uri).size ?? 0;
  }

  if (size > MERCHANT_IMAGE_MAX_BYTES) {
    throw new Error(t("productForm.imageTooLarge"));
  }

  return {
    uri: optimizedImage.uri,
    name: `${kind}-${Date.now()}.jpg`,
    type: "image/jpeg",
  };
}

async function uploadMerchantImage({
  asset,
  kind,
  t,
  toast,
  uploadLogo,
  uploadCover,
  onSettled,
}: {
  asset: ImagePicker.ImagePickerAsset;
  kind: ImageKind;
  t: Translate;
  toast: ReturnType<typeof useToast>["toast"];
  uploadLogo: ReturnType<typeof useUploadMerchantLogo>;
  uploadCover: ReturnType<typeof useUploadMerchantCover>;
  onSettled: () => void;
}): Promise<void> {
  try {
    const optimized = await optimizeMerchantImage(asset, kind, t);
    if (kind === "logo") {
      await uploadLogo.mutateAsync(optimized);
      toast.show({ variant: "success", label: t("merchantProfile.logoUpdated") });
    } else {
      await uploadCover.mutateAsync(optimized);
      toast.show({ variant: "success", label: t("merchantProfile.coverUpdated") });
    }
  } catch (error) {
    toast.show({
      variant: "destructive",
      label:
        kind === "logo"
          ? t("merchantProfile.logoUpdateFailed")
          : t("merchantProfile.coverUpdateFailed"),
      description: getErrorMessage(error),
    });
  } finally {
    onSettled();
  }
}

async function pickMerchantImage({
  kind,
  t,
  toast,
  uploadLogo,
  uploadCover,
  onStart,
  onSettled,
}: {
  kind: ImageKind;
  t: Translate;
  toast: ReturnType<typeof useToast>["toast"];
  uploadLogo: ReturnType<typeof useUploadMerchantLogo>;
  uploadCover: ReturnType<typeof useUploadMerchantCover>;
  onStart: () => void;
  onSettled: () => void;
}): Promise<void> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    toast.show({
      variant: "warning",
      label: t("productForm.photoPermission"),
      description: t("productForm.photoPermissionDescription"),
    });
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: "images",
    allowsEditing: true,
    aspect: kind === "logo" ? [1, 1] : [16, 9],
    quality: 1,
  });
  if (result.canceled) return;

  onStart();
  await uploadMerchantImage({
    asset: result.assets[0],
    kind,
    t,
    toast,
    uploadLogo,
    uploadCover,
    onSettled,
  });
}

function profileFormValues(
  profile: App.Data.Merchant.Profile.MerchantProfileData
): MerchantProfileFormValues {
  return {
    cuisine_ids: profile.cuisines.length ? profile.cuisines.map((item) => item.id) : undefined,
    restaurant_type_ids: profile.restaurant_types.length
      ? profile.restaurant_types.map((item) => item.id)
      : undefined,
    name: profile.name,
    description: profile.description ?? "",
    phone: profile.phone ?? "",
    email: profile.email ?? "",
    website: profile.website ?? "",
    terms: profile.terms ?? "",
    dine_in: profile.dine_in,
    takeaway: profile.takeaway,
    delivery: profile.delivery,
    tax_is_enable: profile.tax_is_enable,
    tax_name: profile.tax_name ?? "",
    tax_value: profile.tax_value !== null ? String(profile.tax_value) : "",
    charge_app_payment_fee_to_customer: profile.charge_app_payment_fee_to_customer,
  };
}

async function saveMerchantProfile({
  values,
  section,
  updateProfile,
  reset,
  t,
  toast,
  setError,
}: {
  values: MerchantProfileFormValues;
  section: MerchantProfileSection;
  updateProfile: ReturnType<typeof useUpdateMerchantProfile>;
  reset: (values: MerchantProfileFormValues) => void;
  t: Translate;
  toast: ReturnType<typeof useToast>["toast"];
  setError: UseFormSetError<MerchantProfileFormValues>;
}): Promise<void> {
  try {
    const updated = await updateProfile.mutateAsync(merchantProfileRequest(section, values));
    reset(profileFormValues(updated));
    toast.show({ variant: "success", label: t("merchantProfile.updated") });
  } catch (error) {
    if (isApiError(error)) {
      for (const field of merchantProfileFields[section]) {
        const entry = Object.entries(error.errors ?? {}).find(
          ([key]) => key === field || key.startsWith(`${field}.`)
        );
        if (entry?.[1]?.[0]) setError(field, { type: "server", message: entry[1][0] });
      }
    }
    const message = getErrorMessage(error);
    setError("root.server", { type: "server", message });
    toast.show({
      variant: "destructive",
      label: t("merchantProfile.updateFailed"),
      description: message,
    });
  }
}

function SectionHeading({ title, description }: { title: string; description?: string }) {
  return (
    <Card.Header className="pb-2 p-0">
      <View className="gap-1">
        <Card.Title>{title}</Card.Title>
        {description ? <Card.Description>{description}</Card.Description> : null}
      </View>
    </Card.Header>
  );
}

function ClassificationPicker({
  control,
  name,
  options,
}: {
  control: Control<MerchantProfileFormValues>;
  name: "cuisine_ids" | "restaurant_type_ids";
  options: App.Data.Merchant.Profile.MerchantProfileClassificationData[];
}) {
  const { t } = useTranslation();
  const { isSubmitting } = useFormState({ control });
  const {
    field,
    fieldState: { error },
  } = useController({ control, name });
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<string[]>([]);
  const [search, setSearch] = React.useState("");
  const iconColor = useCSSVariable("--color-muted-foreground") as string;
  const title =
    name === "cuisine_ids" ? t("merchantProfile.cuisines") : t("merchantProfile.restaurantTypes");
  const selected = new Set(field.value);
  const selectedOptions = options.filter((option) => selected.has(option.id));
  const summary = selectedOptions.map((option) => option.name).join(", ");
  const matches = options.filter((option) =>
    option.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
  );

  return (
    <SelectionMode
      values={options.map((option) => option.id)}
      selected={draft}
      onSelectedChange={setDraft}
    >
      <View className="gap-2">
        <Label>{title}</Label>
        <Pressable
          className="min-h-12 flex-row items-center gap-3 rounded-xl border border-border p-3"
          disabled={isSubmitting || !options.length}
          accessibilityRole="button"
          accessibilityState={{ disabled: isSubmitting || !options.length, expanded: open }}
          accessibilityLabel={`${title}: ${summary || t("merchantProfile.selectMultiple")}`}
          onPress={() => {
            setDraft(field.value ?? []);
            setSearch("");
            setOpen(true);
          }}
        >
          <View className="flex-1 flex-row flex-wrap gap-2">
            {selectedOptions.length ? (
              selectedOptions.map((option) => <Chip key={option.id}>{option.name}</Chip>)
            ) : (
              <Typography type="body-sm" muted>
                {t("merchantProfile.selectMultiple")}
              </Typography>
            )}
          </View>
          <AppIcon icon={AppIcons.chevronDown} size={20} color={iconColor} />
        </Pressable>
        {!options.length && (
          <Typography type="body-sm" muted>
            {t("merchantProfile.noOptions")}
          </Typography>
        )}
        {error?.message && (
          <Typography type="body-sm" className="text-destructive" accessibilityLiveRegion="polite">
            {error.message}
          </Typography>
        )}
      </View>
      <SelectionMode.Sheet
        open={open}
        onOpenChange={setOpen}
        title={title}
        hideSelectAll
        className="mx-auto w-full max-w-3xl"
      >
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder={t("common.search")}
          accessibilityLabel={t("common.search")}
          panel="never"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {!matches.length && <Typography muted>{t("merchantProfile.noSearchResults")}</Typography>}
        <SelectionMode.Group>
          {matches.map((option) => (
            <SelectionMode.Item key={option.id} value={option.id}>
              <Typography>{option.name}</Typography>
            </SelectionMode.Item>
          ))}
        </SelectionMode.Group>
        <SelectionMode.Bar showWhenEmpty>
          <SelectionMode.Action
            disabled={!draft.length}
            onPress={(values) => {
              field.onChange(values);
              field.onBlur();
              setOpen(false);
            }}
          >
            {t("common.done")}
          </SelectionMode.Action>
        </SelectionMode.Bar>
      </SelectionMode.Sheet>
    </SelectionMode>
  );
}

function ProfileClassifications({ control }: { control: Control<MerchantProfileFormValues> }) {
  const options = useMerchantProfileOptions();
  if (options.isPending) return <CategoryFieldsSkeleton />;
  if (options.isError)
    return <RequestError error={options.error} onRetry={() => void options.refetch()} />;
  return (
    <View className="gap-5">
      <ClassificationPicker control={control} name="cuisine_ids" options={options.data.cuisines} />
      <ClassificationPicker
        control={control}
        name="restaurant_type_ids"
        options={options.data.restaurant_types}
      />
    </View>
  );
}

function DetailsForm({
  section,
  control,
  errors,
}: {
  section: "business" | "contact" | "terms";
  control: Control<MerchantProfileFormValues>;
  errors: FieldErrors<MerchantProfileFormValues>;
}) {
  const { t } = useTranslation();
  const fields = {
    business: [
      { name: "name", label: t("merchantProfile.name") },
      { name: "description", label: t("merchantProfile.description"), multiline: true },
    ],
    contact: [
      { name: "phone", label: t("merchantProfile.phone") },
      { name: "email", label: t("merchantProfile.email") },
      { name: "website", label: t("merchantProfile.website") },
    ],
    terms: [{ name: "terms", label: t("merchantProfile.terms"), multiline: true }],
  } as const;
  return (
    <Card>
      <Card.Content className="gap-5 pt-4">
        {fields[section].map((item) => (
          <Controller
            key={item.name}
            control={control}
            name={item.name}
            render={({ field }) =>
              "multiline" in item ? (
                <Textarea
                  ref={field.ref}
                  label={item.label}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  rows={item.name === "terms" ? 6 : 4}
                  description={
                    item.name === "terms"
                      ? t("merchantProfile.termsHint")
                      : t("merchantProfile.generalDescription")
                  }
                  errorMessage={errors[item.name]?.message}
                />
              ) : (
                <Input
                  ref={field.ref}
                  label={item.label}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  errorMessage={errors[item.name]?.message}
                  isRequired={item.name === "name"}
                  autoCapitalize={
                    item.name === "email" || item.name === "website" ? "none" : "sentences"
                  }
                  keyboardType={
                    item.name === "phone"
                      ? "phone-pad"
                      : item.name === "email"
                        ? "email-address"
                        : item.name === "website"
                          ? "url"
                          : "default"
                  }
                />
              )
            }
          />
        ))}
      </Card.Content>
    </Card>
  );
}

function ImagesTab({ logoUri, coverUri }: { logoUri: string | null; coverUri: string | null }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const uploadLogo = useUploadMerchantLogo();
  const uploadCover = useUploadMerchantCover();
  const [uploadingKind, setUploadingKind] = React.useState<ImageKind | null>(null);
  const iconColor = useCSSVariable("--color-muted-foreground") as string;
  const pick = (kind: ImageKind) =>
    pickMerchantImage({
      kind,
      t,
      toast,
      uploadLogo,
      uploadCover,
      onStart: () => setUploadingKind(kind),
      onSettled: () => setUploadingKind(null),
    });

  return (
    <View className="gap-6">
      <Card>
        <Card.Header>
          <Card.Title>{t("merchantProfile.logo")}</Card.Title>
        </Card.Header>
        <Card.Content className="flex-row items-center gap-4">
          <View className="size-20 items-center justify-center overflow-hidden rounded-xl bg-secondary">
            {logoUri ? (
              <Image source={{ uri: logoUri }} className="size-full" contentFit="contain" />
            ) : (
              <AppIcon icon={AppIcons.image} size={28} color={iconColor} />
            )}
          </View>
          <View className="flex-1 items-start gap-2">
            <Button
              variant="outline"
              className="min-h-12"
              loading={uploadingKind === "logo"}
              disabled={!!uploadingKind}
              onPress={() => void pick("logo")}
            >
              {t("merchantProfile.changeLogo")}
            </Button>
            <Typography type="body-xs" muted>
              {t("merchantProfile.imageRequirements")}
            </Typography>
          </View>
        </Card.Content>
      </Card>
      <Card>
        <Card.Header>
          <Card.Title>{t("merchantProfile.cover")}</Card.Title>
          <Card.Description>{t("merchantProfile.imagesDescription")}</Card.Description>
        </Card.Header>
        <Card.Content className="gap-4">
          <View className="w-full max-w-96">
            <View
              style={{ aspectRatio: 16 / 9 }}
              className="w-full items-center justify-center overflow-hidden rounded-xl bg-secondary"
            >
              {coverUri ? (
                <Image source={{ uri: coverUri }} className="size-full" contentFit="cover" />
              ) : (
                <AppIcon icon={AppIcons.image} size={32} color={iconColor} />
              )}
            </View>
          </View>
          <Button
            variant="outline"
            className="min-h-12 self-start"
            loading={uploadingKind === "cover"}
            disabled={!!uploadingKind}
            onPress={() => void pick("cover")}
          >
            {t("merchantProfile.changeCover")}
          </Button>
          <Typography type="body-xs" muted>
            {t("merchantProfile.imageRequirements")}
          </Typography>
        </Card.Content>
      </Card>
      <Typography type="body-sm" muted>
        {t("merchantProfile.imagesAutoSave")}
      </Typography>
    </View>
  );
}

function TypeTab({ control }: { control: Control<MerchantProfileFormValues> }) {
  const { t } = useTranslation();
  const { isSubmitting } = useFormState({ control });
  const color = useCSSVariable("--color-muted-foreground") as string;
  const rows = [
    {
      name: "dine_in",
      label: t("merchantProfile.dineIn"),
      description: t("merchantProfile.dineInHint"),
      icon: AppIcons.restaurant,
    },
    {
      name: "takeaway",
      label: t("merchantProfile.takeaway"),
      description: t("merchantProfile.takeawayHint"),
      icon: AppIcons.bag,
    },
    {
      name: "delivery",
      label: t("merchantProfile.delivery"),
      description: t("merchantProfile.deliveryHint"),
      icon: AppIcons.bicycle,
    },
  ] as const;
  return (
    <View className="gap-6">
      <Frame variant="plain">
        <Frame.Header>
          <Frame.Title>{t("merchantProfile.typeTitle")}</Frame.Title>
        </Frame.Header>
        <Frame.Panel>
          {rows.map((row, index) => (
            <Controller
              key={row.name}
              control={control}
              name={row.name}
              render={({ field }) => (
                <Frame.Row divided={index > 0}>
                  <Frame.Media>
                    <AppIcon icon={row.icon} size={21} color={color} />
                  </Frame.Media>
                  <Frame.Content>
                    <Frame.Title>{row.label}</Frame.Title>
                    <Frame.Description>{row.description}</Frame.Description>
                  </Frame.Content>
                  <Frame.Actions>
                    <Switch
                      value={field.value}
                      onValueChange={field.onChange}
                      label={row.label}
                      disabled={isSubmitting}
                    />
                  </Frame.Actions>
                </Frame.Row>
              )}
            />
          ))}
        </Frame.Panel>
      </Frame>
      <Card>
        <Card.Header>
          <Card.Title>{t("merchantProfile.categoriesHeading")}</Card.Title>
          <Card.Description>{t("merchantProfile.categoriesDescription")}</Card.Description>
        </Card.Header>
        <Card.Content>
          <ProfileClassifications control={control} />
        </Card.Content>
      </Card>
    </View>
  );
}

function TaxTab({
  control,
  errors,
}: {
  control: Control<MerchantProfileFormValues>;
  errors: FieldErrors<MerchantProfileFormValues>;
}) {
  const { t } = useTranslation();
  const taxEnabled = useWatch({ control, name: "tax_is_enable" });
  const {
    field: {
      value: taxFieldValue,
      onChange: taxFieldChange,
      onBlur: taxFieldBlur,
      ref: taxFieldRef,
    },
  } = useController({ control, name: "tax_value" });
  const { localizedInputProps: taxInput } = useLocalizedNumberInput({
    value: taxFieldValue,
    onChange: taxFieldChange,
    formatOptions: { useGrouping: false, minimumFractionDigits: 0, maximumFractionDigits: 2 },
    minValue: 0,
    inputProps: { onBlur: taxFieldBlur },
  });

  return (
    <View className="gap-6">
      <Card className="gap-3 p-4">
        <SectionHeading title={t("merchantProfile.taxCalculationTitle")} />
        <Card.Content className="gap-4 p-0">
          <Controller
            control={control}
            name="tax_is_enable"
            render={({ field: { value, onChange } }) => (
              <View className="flex-row items-center justify-between gap-3">
                <Typography type="body-sm" weight="semibold">
                  {t("merchantProfile.taxEnable")}
                </Typography>
                <Switch
                  value={value}
                  onValueChange={onChange}
                  label={t("merchantProfile.taxEnable")}
                />
              </View>
            )}
          />

          {taxEnabled ? (
            <View className="flex-col gap-4 md:flex-row">
              <Controller
                control={control}
                name="tax_name"
                render={({ field: { value, onChange, onBlur, ref } }) => (
                  <Input
                    size="sm"
                    ref={ref}
                    label={t("merchantProfile.taxName")}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    errorMessage={errors.tax_name?.message}
                    containerClassName="flex-1"
                    isRequired
                  />
                )}
              />
              <Input
                size="sm"
                ref={taxFieldRef}
                containerClassName="flex-1"
                label={t("merchantProfile.taxValue")}
                errorMessage={errors.tax_value?.message}
                isRequired
                keyboardType="decimal-pad"
                {...taxInput}
              />
            </View>
          ) : null}
        </Card.Content>
      </Card>

      <Card className="gap-3 p-4">
        <SectionHeading title={t("merchantProfile.feesTitle")} />
        <Card.Content className="p-0">
          <Controller
            control={control}
            name="charge_app_payment_fee_to_customer"
            render={({ field: { value, onChange } }) => (
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1 gap-1">
                  <Typography type="body-sm" weight="semibold">
                    {t("merchantProfile.chargeFeeToCustomer")}
                  </Typography>
                  <Typography type="body-sm" muted>
                    {t("merchantProfile.feesHint")}
                  </Typography>
                </View>
                <Switch
                  value={value}
                  onValueChange={onChange}
                  label={t("merchantProfile.chargeFeeToCustomer")}
                />
              </View>
            )}
          />
        </Card.Content>
      </Card>
    </View>
  );
}

function MerchantProfileContent({
  t,
  profile,
  section,
  control,
  errors,
  isDirty,
  isSaving,
  onSubmit,
}: {
  t: Translate;
  profile: App.Data.Merchant.Profile.MerchantProfileData;
  section: MerchantProfileSection;
  control: Control<MerchantProfileFormValues>;
  errors: FieldErrors<MerchantProfileFormValues>;
  isDirty: boolean;
  isSaving: boolean;
  onSubmit: () => void;
}) {
  const insets = useSafeAreaInsets();
  const title = {
    business: t("merchantProfile.businessDetails"),
    contact: t("merchantProfile.contactInformation"),
    images: t("merchantProfile.imagesTitle"),
    orders: t("merchantProfile.orderSettings"),
    tax: t("merchantProfile.taxAndFees"),
    terms: t("merchantProfile.terms"),
  }[section];
  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ title }} />
      <KeyboardAwareScrollView
        className="flex-1"
        contentContainerClassName="items-center px-4 py-6 md:px-6"
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
      >
        <View className="w-full max-w-3xl gap-6">
          {(section === "business" || section === "contact" || section === "terms") && (
            <DetailsForm section={section} control={control} errors={errors} />
          )}
          {section === "images" && (
            <ImagesTab logoUri={profile.logo_url} coverUri={profile.cover_url} />
          )}
          {section === "orders" && <TypeTab control={control} />}
          {section === "tax" && <TaxTab control={control} errors={errors} />}
          {errors.root?.server?.message && (
            <Typography
              type="body-sm"
              className="text-destructive"
              accessibilityLiveRegion="polite"
            >
              {errors.root.server.message}
            </Typography>
          )}
        </View>
      </KeyboardAwareScrollView>
      {section !== "images" && (
        <View
          className="border-t border-border bg-background px-4 pt-3 md:px-6"
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        >
          <View className="mx-auto w-full max-w-3xl">
            <Button loading={isSaving} disabled={!isDirty || isSaving} onPress={onSubmit}>
              {t("merchantProfile.saveChanges")}
            </Button>
          </View>
        </View>
      )}
    </View>
  );
}

export default function MerchantProfileEditor({ section }: { section: MerchantProfileSection }) {
  const merchantId = useAuth((state) => state.merchantId);
  return <MerchantProfileForm key={`${merchantId}:${section}`} section={section} />;
}

function MerchantProfileForm({ section }: { section: MerchantProfileSection }): React.JSX.Element {
  const { t } = useTranslation();
  const { toast } = useToast();
  const profileQuery = useMerchantProfile();
  const updateProfile = useUpdateMerchantProfile();

  const profile = profileQuery.data;
  const formValues = profile ? profileFormValues(profile) : undefined;

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<MerchantProfileFormValues>({
    resolver: merchantProfileSectionResolver(t, section),
    defaultValues: {
      name: "",
      description: "",
      phone: "",
      email: "",
      website: "",
      terms: "",
      dine_in: true,
      takeaway: true,
      delivery: false,
      tax_is_enable: false,
      tax_name: "",
      tax_value: "",
      charge_app_payment_fee_to_customer: false,
    },
    values: formValues,
    resetOptions: { keepDirtyValues: true, keepErrors: true },
  });

  usePreventRemove(isDirty && !updateProfile.isPending, ({ repeat }) => {
    NativeAlert.alert(t("accountHub.unsaved"), t("accountHub.discardDescription"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("accountHub.discard"),
        style: "destructive",
        onPress: () => {
          reset(formValues);
          repeat();
        },
      },
    ]);
  });
  if (!profile && !profileQuery.isError) return <ProfileSkeleton section={section} />;
  if (profileQuery.isError || !profile)
    return <RequestError error={profileQuery.error} onRetry={() => void profileQuery.refetch()} />;

  const submitProfile = async (values: MerchantProfileFormValues) => {
    await saveMerchantProfile({ values, section, updateProfile, reset, t, toast, setError });
  };

  return (
    <MerchantProfileContent
      t={t}
      profile={profile}
      control={control}
      errors={errors}
      section={section}
      isDirty={isDirty}
      isSaving={updateProfile.isPending}
      onSubmit={() => void handleSubmit(submitProfile)()}
    />
  );
}
