import { Accordion, Badge, Button, Card, Skeleton, Typography, useToast } from "panelui-native";
import { useCSSVariable } from "uniwind";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { useNotificationPermission } from "@/hooks/use-notification-permission";
import type { Translate } from "@/locales";
import {
  getDevicePushToken,
  registerCurrentDevicePushToken,
  scheduleTestNotification,
} from "@/services/notifications";
import { useTranslation } from "@/stores/use-locale";
import Constants from "expo-constants";
import React from "react";
import { Linking, ScrollView, View } from "react-native";

async function sendTestNotification(
  t: Translate,
  toast: ReturnType<typeof useToast>["toast"]
): Promise<void> {
  try {
    await scheduleTestNotification(
      t("notifications.testNotificationTitle"),
      t("notifications.testNotificationBody")
    );
    toast.show({ variant: "success", label: t("notifications.testScheduled") });
  } catch (error) {
    toast.show({
      variant: "destructive",
      label: t("notifications.testFailed"),
      description: error instanceof Error ? error.message : undefined,
    });
  }
}

export default function NotificationsSettingsScreen(): React.JSX.Element {
  const { t } = useTranslation();
  const { toast } = useToast();
  const permission = useNotificationPermission();
  const isProduction = Constants.expoConfig?.extra?.buildVariant === "production";

  const handleRequest = async () => {
    try {
      const nextPermission = await permission.request();
      toast.show({
        variant: nextPermission.status === "granted" ? "success" : "warning",
        label:
          nextPermission.status === "granted"
            ? t("notifications.permissionGranted")
            : t("notifications.permissionNotGranted"),
      });
      if (nextPermission.status === "granted") {
        void registerCurrentDevicePushToken().catch(() => undefined);
      }
    } catch (error) {
      toast.show({
        variant: "destructive",
        label: t("notifications.permissionRequestFailed"),
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  const handleOpenSettings = async () => {
    try {
      await Linking.openSettings();
    } catch (error) {
      toast.show({
        variant: "destructive",
        label: t("notifications.openSettingsFailed"),
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-4 py-6 pb-10 md:px-6"
    >
      <View className="mx-auto w-full max-w-3xl gap-6">
        <NotificationPermissionCard
          permission={permission}
          onRequest={handleRequest}
          onOpenSettings={handleOpenSettings}
        />
        {!isProduction && !permission.isLoading && permission.status === "granted" && (
          <NotificationDiagnostics />
        )}
      </View>
    </ScrollView>
  );
}

function NotificationPermissionCard({
  permission,
  onRequest,
  onOpenSettings,
}: {
  permission: ReturnType<typeof useNotificationPermission>;
  onRequest: () => void;
  onOpenSettings: () => void;
}) {
  const { t } = useTranslation();
  const iconColor = useCSSVariable("--color-muted-foreground") as string;

  return (
    <Card>
      <Card.Header>
        <View className="flex-row items-center gap-3">
          <View className="size-10 items-center justify-center rounded-xl bg-secondary">
            <AppIcon icon={AppIcons.notifications} size={22} color={iconColor} />
          </View>
          <View className="flex-1 gap-2">
            <Card.Title>{t("notifications.deviceTitle")}</Card.Title>
            {permission.isLoading ? (
              <Skeleton className="h-5 w-24" label={t("notifications.loading")} />
            ) : (
              <Badge
                className="self-start"
                size="sm"
                variant={
                  permission.status === "granted"
                    ? "success"
                    : permission.status === "denied"
                      ? "warning"
                      : "secondary"
                }
              >
                {t(`notifications.permission.${permission.status}`)}
              </Badge>
            )}
          </View>
        </View>
      </Card.Header>
      <Card.Content>
        {permission.isLoading ? (
          <View className="gap-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </View>
        ) : (
          <Typography type="body-sm" muted accessibilityLiveRegion="polite">
            {permission.status === "granted"
              ? t("notifications.enabledDescription")
              : t(`notifications.descriptionByStatus.${permission.status}`)}
          </Typography>
        )}
      </Card.Content>
      <NotificationPermissionAction
        permission={permission}
        onRequest={onRequest}
        onOpenSettings={onOpenSettings}
      />
    </Card>
  );
}

function NotificationPermissionAction({
  permission,
  onRequest,
  onOpenSettings,
}: {
  permission: ReturnType<typeof useNotificationPermission>;
  onRequest: () => void;
  onOpenSettings: () => void;
}) {
  const { t } = useTranslation();
  const canRequest =
    permission.status === "undetermined" ||
    (permission.status === "denied" && permission.canAskAgain);
  const canOpenSettings =
    permission.status === "granted" || (permission.status === "denied" && !permission.canAskAgain);

  if (permission.isLoading || (!canRequest && !canOpenSettings)) return null;
  return (
    <Card.Footer variant="panel">
      <Button
        className="w-full"
        variant={canRequest ? "primary" : "outline"}
        loading={permission.isRequesting}
        disabled={permission.isRequesting}
        onPress={canRequest ? onRequest : onOpenSettings}
      >
        {canRequest ? t("notifications.allow") : t("notifications.manageSettings")}
      </Button>
    </Card.Footer>
  );
}

function NotificationDiagnostics() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [isSendingTest, setIsSendingTest] = React.useState(false);
  const [pushToken, setPushToken] = React.useState<string | null>(null);
  const [isGettingToken, setIsGettingToken] = React.useState(false);

  const handleSendTest = async () => {
    setIsSendingTest(true);
    await sendTestNotification(t, toast).finally(() => setIsSendingTest(false));
  };
  const handleGetToken = async () => {
    setIsGettingToken(true);
    await getDevicePushToken()
      .then((token) => {
        setPushToken(token);
        toast.show({ variant: "success", label: t("notifications.tokenReady") });
      })
      .catch((error: unknown) => {
        toast.show({
          variant: "destructive",
          label: t("notifications.tokenFailed"),
          description: error instanceof Error ? error.message : undefined,
        });
      })
      .finally(() => setIsGettingToken(false));
  };

  return (
    <Accordion variant="bordered" keepMounted>
      <Accordion.Item value="diagnostics">
        <Accordion.Trigger>
          <Accordion.Title>{t("notifications.diagnosticsTitle")}</Accordion.Title>
          <Accordion.Indicator />
        </Accordion.Trigger>
        <Accordion.Content className="gap-4">
          <Button
            variant="outline"
            loading={isSendingTest}
            disabled={isSendingTest}
            onPress={handleSendTest}
          >
            {t("notifications.sendTest")}
          </Button>
          <Button
            variant="ghost"
            loading={isGettingToken}
            disabled={isGettingToken}
            onPress={handleGetToken}
          >
            {t("notifications.getToken")}
          </Button>
          {pushToken && (
            <View className="gap-2 rounded-xl bg-surface-secondary p-3">
              <Typography type="body-xs" weight="semibold">
                {t("notifications.tokenLabel")}
              </Typography>
              <Typography selectable type="body-xs" muted>
                {pushToken}
              </Typography>
            </View>
          )}
          <Typography type="body-xs" muted>
            {t("notifications.localOnlyNotice")}
          </Typography>
        </Accordion.Content>
      </Accordion.Item>
    </Accordion>
  );
}
