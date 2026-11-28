import SignOutButton from "@/components/common/sign-out-button";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { useCSSVariable } from "uniwind";
import { ScrollView, View } from "react-native";
import { Frame, Button, Card } from "panelui-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/stores/use-auth";
import { useTranslation } from "@/stores/use-locale";
import { signOut } from "@/services/auth";
import ConfirmationDialog from "@/components/common/confirmation-dialog";
import { useState } from "react";

export default function AccountScreen() {
  const router = useRouter();
  const { locale, t } = useTranslation();
  const mutedColor = useCSSVariable("--color-muted-foreground") as string;
  const icons = { password: AppIcons.lockClosed, email: AppIcons.mail, sessions: AppIcons.desktop };
  const user = useAuth((s) => s.user);
  const activeMerchant = useAuth((s) => s.activeMerchant);
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="items-center px-4 py-6 pb-10 md:px-6"
    >
      <View className="w-full max-w-3xl gap-6">
        {user?.email_verified === false ? (
          <Button variant="outline" onPress={() => router.push("/settings/security")}>
            {t("accountAuth.verifyPrompt")}
          </Button>
        ) : null}
        <Card>
          <Card.Header>
            <Card.Title>{user?.name}</Card.Title>
            <Card.Description>{user?.email}</Card.Description>
          </Card.Header>
          <Card.Footer>
            <Button variant="outline" onPress={() => router.push("/settings/edit-profile")}>
              {t("accountHub.editProfile")}
            </Button>
          </Card.Footer>
        </Card>
        <Frame variant="plain">
          <Frame.Header>
            <Frame.Title>{t("accountHub.security")}</Frame.Title>
          </Frame.Header>
          <Frame.Panel>
            {(["password", "email", "sessions"] as const).map((action) => (
              <Frame.Row
                key={action}
                onPress={() => router.push({ pathname: "/settings/security", params: { action } })}
              >
                <Frame.Media>
                  <AppIcon icon={icons[action]} size={22} color={mutedColor} />
                </Frame.Media>
                <Frame.Content>
                  <Frame.Title>{t(`accountAuth.${action}`)}</Frame.Title>
                  <Frame.Description numberOfLines={3}>
                    {action === "email" ? user?.email : t(`accountHub.${action}Description`)}
                  </Frame.Description>
                </Frame.Content>
                <Frame.Actions>
                  <AppIcon icon={AppIcons.chevronForward} size={20} color={mutedColor} />
                </Frame.Actions>
              </Frame.Row>
            ))}
          </Frame.Panel>
        </Frame>
        <Frame variant="plain">
          <Frame.Header>
            <Frame.Title>{t("accountHub.preferences")}</Frame.Title>
          </Frame.Header>
          <Frame.Panel>
            <Frame.Row className="min-h-16" onPress={() => router.push("/settings/language")}>
              <Frame.Media>
                <AppIcon icon={AppIcons.language} size={22} color={mutedColor} />
              </Frame.Media>
              <Frame.Content>
                <Frame.Title>{t("settings.language")}</Frame.Title>
                <Frame.Description>
                  {t(locale === "id" ? "settings.indonesian" : "settings.english")}
                </Frame.Description>
              </Frame.Content>
              <Frame.Actions>
                <AppIcon icon={AppIcons.chevronForward} size={20} color={mutedColor} />
              </Frame.Actions>
            </Frame.Row>
          </Frame.Panel>
        </Frame>

        <Frame variant="plain">
          <Frame.Panel>
            <Frame.Row
              className="min-h-16"
              onPress={() =>
                router.push({ pathname: "/settings/security", params: { action: "deletion" } })
              }
            >
              <Frame.Media>
                <AppIcon icon={AppIcons.trash} size={22} color={mutedColor} />
              </Frame.Media>
              <Frame.Content>
                <Frame.Title>{t("accountAuth.deletion")}</Frame.Title>
                <Frame.Description numberOfLines={3}>
                  {t("accountHub.deletionDescription")}
                </Frame.Description>
              </Frame.Content>
              <Frame.Actions>
                <AppIcon icon={AppIcons.chevronForward} size={20} color={mutedColor} />
              </Frame.Actions>
            </Frame.Row>
          </Frame.Panel>
        </Frame>
        <Frame variant="plain">
          <Frame.Header>
            <Frame.Title>{t("accountHub.merchant")}</Frame.Title>
          </Frame.Header>
          <Frame.Panel>
            <Frame.Row
              className="min-h-16"
              onPress={() => router.push("/settings/choose-merchant")}
            >
              <Frame.Media>
                <AppIcon icon={AppIcons.storefront} size={22} color={mutedColor} />
              </Frame.Media>
              <Frame.Content>
                <Frame.Title>{t("accountHub.switchMerchant")}</Frame.Title>
                <Frame.Description numberOfLines={2}>
                  {activeMerchant?.name ?? t("accountAuth.chooseMerchant")}
                </Frame.Description>
              </Frame.Content>
              <Frame.Actions>
                <AppIcon icon={AppIcons.chevronForward} size={20} color={mutedColor} />
              </Frame.Actions>
            </Frame.Row>
          </Frame.Panel>
        </Frame>
        <SignOutButton onPress={() => setConfirm(true)}>{t("accountHub.signOut")}</SignOutButton>
      </View>
      <ConfirmationDialog
        confirmIntent="signOut"
        open={confirm}
        onOpenChange={setConfirm}
        title={t("accountHub.signOut")}
        description={t("accountHub.signOutDescription")}
        confirmLabel={t("accountHub.signOut")}
        onConfirm={() => {
          setPending(true);
          void signOut().finally(() => setPending(false));
        }}
        disabled={pending}
      />
    </ScrollView>
  );
}
