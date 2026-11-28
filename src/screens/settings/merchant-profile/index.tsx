import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import RequestError from "@/components/common/request-error";
import { StyledImage as Image } from "@/components/common/styled-image";
import { useMerchantProfile } from "@/hooks/db/use-merchant-profile";
import { useAuth } from "@/stores/use-auth";
import { useTranslation } from "@/stores/use-locale";
import type { MerchantProfileSection } from "@/utils/merchant-profile";
import { router, Stack } from "expo-router";
import { Button, Card, Frame, Typography } from "panelui-native";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useCSSVariable } from "uniwind";
import MerchantQrOverlay from "./merchant-qr-overlay";
import ProfileSkeleton from "./profile-skeleton";

export default function MerchantProfileScreen() {
  const merchantId = useAuth((state) => state.merchantId);
  return <ProfileOverview key={merchantId} />;
}

function ProfileOverview() {
  const { t } = useTranslation();
  const query = useMerchantProfile();
  const [qrOpen, setQrOpen] = useState(false);
  const color = useCSSVariable("--color-muted-foreground") as string;
  const profile = query.data;
  const open = (section: MerchantProfileSection) =>
    router.push({ pathname: "/settings/merchant-profile-edit", params: { section } });
  if (!profile && !query.isError) return <ProfileSkeleton />;
  if (query.isError || !profile)
    return <RequestError error={query.error} onRetry={() => void query.refetch()} />;
  const orderTypes = [
    profile.dine_in && t("merchantProfile.dineIn"),
    profile.takeaway && t("merchantProfile.takeaway"),
    profile.delivery && t("merchantProfile.delivery"),
  ]
    .filter(Boolean)
    .join(", ");
  const categories = [...profile.cuisines, ...profile.restaurant_types]
    .map((item) => item.name)
    .join(" · ");
  const groups = [
    [
      {
        section: "business",
        icon: AppIcons.storefront,
        label: t("merchantProfile.businessDetails"),
        description: profile.name,
      },
      {
        section: "contact",
        icon: AppIcons.mail,
        label: t("merchantProfile.contactInformation"),
        description:
          [profile.email, profile.phone].filter(Boolean).join(" · ") ||
          t("merchantProfile.contactHint"),
      },
      {
        section: "images",
        icon: AppIcons.image,
        label: t("merchantProfile.imagesTitle"),
        description: t("merchantProfile.imagesDescription"),
      },
    ],
    [
      {
        section: "orders",
        icon: AppIcons.bag,
        label: t("merchantProfile.typeTitle"),
        description: orderTypes || t("merchantProfile.noOrderTypes"),
      },
      {
        section: "orders",
        icon: AppIcons.restaurant,
        label: t("merchantProfile.categoriesTitle"),
        description: categories || t("merchantProfile.categoriesDescription"),
      },
      {
        section: "tax",
        icon: AppIcons.receipt,
        label: t("merchantProfile.taxAndFees"),
        description: profile.tax_is_enable
          ? `${profile.tax_name} ${profile.tax_value}%`
          : t("merchantProfile.taxDisabled"),
      },
    ],
    [
      {
        section: "terms",
        icon: AppIcons.informationCircle,
        label: t("merchantProfile.terms"),
        description: profile.terms || t("merchantProfile.termsHint"),
      },
    ],
  ] as const;
  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Button
              variant="ghost"
              size="icon"
              className="min-h-12 min-w-12"
              onPress={() => setQrOpen(true)}
              accessibilityLabel={t("merchantProfile.qrTitle")}
            >
              <AppIcon icon={AppIcons.qrCode} size={22} color={color} />
            </Button>
          ),
        }}
      />
      <MerchantQrOverlay slug={profile.slug} isOpen={qrOpen} onOpenChange={setQrOpen} />
      <ScrollView
        className="flex-1 bg-background"
        contentContainerClassName="items-center px-4 py-6 md:px-6"
      >
        <View className="w-full max-w-3xl gap-6">
          <Card>
            <Card.Content className="flex-row items-center gap-4 pt-4">
              <View className="size-14 items-center justify-center overflow-hidden rounded-xl bg-secondary">
                {profile.logo_url ? (
                  <Image
                    source={{ uri: profile.logo_url }}
                    className="size-full"
                    contentFit="contain"
                  />
                ) : (
                  <AppIcon icon={AppIcons.storefront} size={26} color={color} />
                )}
              </View>
              <View className="flex-1 gap-1">
                <Typography weight="semibold">{profile.name}</Typography>
                <Typography type="body-sm" muted>
                  {t("merchantProfile.businessProfile")}
                </Typography>
              </View>
            </Card.Content>
          </Card>
          {groups.map((rows, group) => (
            <Frame key={group} variant="plain">
              <Frame.Panel>
                {rows.map((row, index) => (
                  <Frame.Row
                    key={row.label}
                    divided={index > 0}
                    chevron
                    onPress={() => open(row.section)}
                  >
                    <Frame.Media>
                      <AppIcon icon={row.icon} size={21} color={color} />
                    </Frame.Media>
                    <Frame.Content>
                      <Frame.Title>{row.label}</Frame.Title>
                      <Frame.Description numberOfLines={2}>{row.description}</Frame.Description>
                    </Frame.Content>
                  </Frame.Row>
                ))}
              </Frame.Panel>
            </Frame>
          ))}
        </View>
      </ScrollView>
    </>
  );
}
