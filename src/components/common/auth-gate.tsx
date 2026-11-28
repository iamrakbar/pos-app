import SignOutButton from "@/components/common/sign-out-button";
import SelectionListRow from "@/components/common/selection-list-row";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Button, Typography, Skeleton, Frame, Alert, EmptyState } from "panelui-native";
import { useCSSVariable } from "uniwind";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { useAuth } from "@/stores/use-auth";
import { useTranslation } from "@/stores/use-locale";
import { getErrorMessage } from "@/api/api-error";
import { signOut } from "@/services/auth";

export default function AuthGate({
  error,
  checking,
  retry,
}: {
  error: unknown;
  checking: boolean;
  retry: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const validated = useAuth((s) => s.validated);
  const merchantId = useAuth((s) => s.merchantId);
  const merchants = useAuth((s) => s.merchants);
  const role = useAuth((s) => s.user?.role_label || s.user?.role);
  const email = useAuth((s) => s.user?.email);
  const mutedColor = useCSSVariable("--color-muted-foreground") as string;
  const [signingOut, setSigningOut] = useState(false);
  const empty = validated && merchants.length === 0;
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="flex-grow items-center px-4 py-6"
    >
      <View className="w-full max-w-xl flex-1 gap-6 pb-safe">
        <View className="gap-2">
          <Typography type="h2">
            {t(validated ? "accountAuth.chooseMerchant" : "accountAuth.restoring")}
          </Typography>
          {email ? <Typography muted>{t("accountHub.signedInAs", { email })}</Typography> : null}
        </View>
        {!validated && checking ? (
          <Frame variant="plain">
            <Frame.Panel>
              {[0, 1, 2].map((index) => (
                <Frame.Row key={index} className="min-h-16">
                  <Frame.Media>
                    <Skeleton
                      className="size-6 rounded-full"
                      label={index === 0 ? t("accountAuth.restoring") : undefined}
                    />
                  </Frame.Media>
                  <Frame.Content>
                    <View className="gap-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </View>
                  </Frame.Content>
                  <Frame.Actions>
                    <Skeleton className="size-6 rounded-full" />
                  </Frame.Actions>
                </Frame.Row>
              ))}
            </Frame.Panel>
          </Frame>
        ) : null}
        {error ? (
          <Alert variant="destructive" accessibilityRole="alert">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Description>{getErrorMessage(error)}</Alert.Description>
            </Alert.Content>
          </Alert>
        ) : null}
        {!validated && !checking ? (
          <Button onPress={() => void retry()}>{t("common.retry")}</Button>
        ) : null}
        {empty ? (
          <EmptyState variant="card">
            <EmptyState.Header>
              <EmptyState.Media variant="icon">
                <AppIcon icon={AppIcons.storefront} size={24} color={mutedColor} />
              </EmptyState.Media>
              <EmptyState.Title>{t("accountHub.noAccess")}</EmptyState.Title>
              <EmptyState.Description>
                {t("accountHub.inviteHint", { email: email ?? "" })}
              </EmptyState.Description>
            </EmptyState.Header>
            <EmptyState.Content>
              <Button loading={checking} disabled={checking} onPress={() => void retry()}>
                {t("accountHub.checkAgain")}
              </Button>
            </EmptyState.Content>
          </EmptyState>
        ) : null}
        {validated && merchants.length > 0 ? (
          <>
            <Frame variant="plain">
              <Frame.Panel>
                {merchants.map((merchant) => (
                  <SelectionListRow
                    key={merchant.id}
                    label={merchant.name}
                    description={role ? t("accountHub.accountRole", { role }) : undefined}
                    icon={AppIcons.storefront}
                    checked={merchantId === merchant.id}
                    onPress={() => useAuth.getState().selectMerchant(merchant.id)}
                  />
                ))}
              </Frame.Panel>
            </Frame>
            <Typography type="body-sm" muted>
              {t("accountHub.accessHint")}
            </Typography>
          </>
        ) : null}
        <View className="flex-1" />
        <SignOutButton
          loading={signingOut}
          disabled={signingOut}
          onPress={async () => {
            setSigningOut(true);
            try {
              await signOut();
            } finally {
              setSigningOut(false);
            }
          }}
        >
          {t("settings.logout")}
        </SignOutButton>
      </View>
    </ScrollView>
  );
}
