import RequestError from "@/components/common/request-error";
import { Typography, Spinner, useToast, Button, Input, Card } from "panelui-native";
import { getErrorMessage, isApiError } from "@/api/api-error";
import { useAccountProfile, useUpdateAccountProfile } from "@/hooks/db/use-account-profile";
import { createAccountSchema, type AccountFormValues } from "@/schemas/account";
import { useAuth } from "@/stores/use-auth";
import { useTranslation } from "@/stores/use-locale";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigation, usePreventRemove } from "expo-router";
import React from "react";
import { Controller, useForm, type Control, type FieldErrors } from "react-hook-form";
import { Alert, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

export default function AccountScreen(): React.JSX.Element {
  const navigation = useNavigation();
  const { locale, t } = useTranslation();
  const { toast } = useToast();
  const storedMerchants = useAuth((state) => state.merchants);
  const activeMerchant = useAuth((state) => state.activeMerchant);
  const merchants =
    storedMerchants.length > 0 ? storedMerchants : activeMerchant ? [activeMerchant] : [];
  const profileQuery = useAccountProfile();
  const updateProfile = useUpdateAccountProfile();
  const accountSchema = createAccountSchema(t);
  const user = profileQuery.data;
  const profileFormValues: AccountFormValues | undefined = user
    ? {
        name: user.name,
        phone: user.phone ?? "",
        locale: user.locale === "en" || user.locale === "id" ? user.locale : locale,
        email: user.email,
        role: user.role,
        roleLabel: user.role_label,
        merchantIds: merchants.map((merchant) => merchant.id),
      }
    : undefined;
  const {
    control,
    clearErrors,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: "",
      phone: "",
      locale,
      email: "",
      role: "",
      roleLabel: "",
      merchantIds: merchants.map((merchant) => merchant.id),
    },
    values: profileFormValues,
    resetOptions: {
      keepDirtyValues: true,
      keepErrors: true,
    },
  });
  usePreventRemove(isDirty && !updateProfile.isPending, ({ data }) => {
    Alert.alert(t("accountHub.unsaved"), t("accountHub.discardDescription"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("accountHub.discard"),
        style: "destructive",
        onPress: () => navigation.dispatch(data.action),
      },
    ]);
  });

  React.useEffect(() => {
    clearErrors();
  }, [clearErrors, locale]);

  if (profileQuery.isLoading || (profileQuery.isFetching && !profileQuery.isFetchedAfterMount)) {
    return (
      <View className="flex-1 items-center justify-center gap-3 py-20">
        <Spinner />
        <Typography type="body-sm" muted>
          {t("profile.loading")}
        </Typography>
      </View>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return <RequestError error={profileQuery.error} onRetry={() => void profileQuery.refetch()} />;
  }

  const submitAccount = async (values: AccountFormValues) => {
    try {
      const updatedUser = await updateProfile.mutateAsync({
        name: values.name.trim(),
        phone: values.phone.trim() || null,
        locale: values.locale,
      });
      reset({
        name: updatedUser.name,
        phone: updatedUser.phone ?? "",
        locale:
          updatedUser.locale === "en" || updatedUser.locale === "id" ? updatedUser.locale : locale,
        email: updatedUser.email,
        role: updatedUser.role,
        roleLabel: updatedUser.role_label,
        merchantIds: values.merchantIds,
      });
      toast.show({ variant: "success", label: t("profile.updated") });
    } catch (error) {
      for (const field of ["name", "phone", "locale"] as const) {
        const message = isApiError(error) ? error.errors?.[field]?.[0] : undefined;
        if (message) setError(field, { type: "server", message });
      }
      const fieldMessage = isApiError(error) ? error.errors?.name?.[0] : undefined;
      if (fieldMessage) setError("name", { type: "server", message: fieldMessage });
      const message = fieldMessage ?? getErrorMessage(error);
      setError("root.server", { type: "server", message });
      toast.show({
        variant: "destructive",
        label: t("profile.updateFailed"),
        description: message,
      });
    }
  };

  return (
    <AccountForm
      control={control}
      errors={errors}
      isDirty={isDirty}
      isPending={updateProfile.isPending}
      onSubmit={() => void handleSubmit(submitAccount)()}
    />
  );
}

function AccountForm({
  control,
  errors,
  isDirty,
  isPending,
  onSubmit,
}: {
  control: Control<AccountFormValues>;
  errors: FieldErrors<AccountFormValues>;
  isDirty: boolean;
  isPending: boolean;
  onSubmit: () => void;
}): React.JSX.Element {
  const { t } = useTranslation();

  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="items-center px-4 py-6 pb-10 md:px-6"
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
    >
      <View className="w-full max-w-3xl gap-6">
        <Card>
          <Card.Header>
            <Card.Description>{t("accountHub.profileDescription")}</Card.Description>
          </Card.Header>
          <Card.Content className="gap-6">
            <Controller
              control={control}
              name="name"
              render={({ field: { value, onChange, onBlur, ref } }) => (
                <Input
                  ref={ref}
                  label={t("profile.name")}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="words"
                  isRequired
                  errorMessage={errors.name?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="phone"
              render={({ field }) => (
                <Input
                  label={t("accountAuth.phone")}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  description={t("accountHub.optional")}
                  keyboardType="phone-pad"
                  errorMessage={errors.phone?.message}
                />
              )}
            />

            {errors.root?.server?.message ? (
              <Typography type="body-sm" className="text-destructive" accessibilityRole="alert">
                {errors.root.server.message}
              </Typography>
            ) : null}
          </Card.Content>
          <Card.Footer>
            <Button
              className="flex-1"
              loading={isPending}
              onPress={onSubmit}
              disabled={!isDirty || isPending}
            >
              {isPending ? t("common.saving") : t("profile.saveChanges")}
            </Button>
          </Card.Footer>
        </Card>
        <Typography type="body-sm" muted>
          {t("accountHub.profileSecurityHint")}
        </Typography>
      </View>
    </KeyboardAwareScrollView>
  );
}
