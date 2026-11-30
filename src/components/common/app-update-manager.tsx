import { useCSSVariable } from "uniwind";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import * as Updates from "expo-updates";
import {
  Button,
  Card,
  Typography,
  Progress,
  Accordion,
  Frame,
  Alert,
  useToast,
} from "panelui-native";
import { useEffect, useRef, useState, type JSX } from "react";
import { Alert as NativeAlert, View } from "react-native";
import { useTranslation } from "@/stores/use-locale";
import { formatDateTime } from "@/utils/format";

type AppUpdateManagerProps = {
  mode: "banner" | "settings";
};

type UpdateActionStatus = "idle" | "checking" | "downloading" | "restarting";

function shortId(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  return value.slice(0, 8);
}

export default function AppUpdateManager({ mode }: AppUpdateManagerProps): JSX.Element | null {
  const { t } = useTranslation();
  const updates = Updates.useUpdates();
  const [themeColorAccent, themeColorBackground] = useCSSVariable([
    "--color-primary",
    "--color-background",
  ]) as [string, string];
  const [actionStatus, setActionStatus] = useState<UpdateActionStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);

  const isBusy =
    updates.isChecking ||
    updates.isDownloading ||
    updates.isRestarting ||
    actionStatus === "checking" ||
    actionStatus === "downloading" ||
    actionStatus === "restarting";
  const isSupported = Updates.isEnabled && !__DEV__;
  const downloadedUpdateId = updates.downloadedUpdate?.updateId ?? "rollback";
  const notAvailable = t("updates.notAvailable");
  const formatDate = (value?: Date | null): string =>
    value
      ? formatDateTime(value, {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : notAvailable;

  const statusText = getUpdateStatusText({ updates, actionStatus, message, t });

  const restartApp = async () => {
    if (!isSupported) {
      NativeAlert.alert(t("updates.unavailableTitle"), statusText);
      return;
    }

    setActionStatus("restarting");
    setMessage(null);
    try {
      await Updates.reloadAsync({
        reloadScreenOptions: {
          backgroundColor: themeColorBackground,
          fade: true,
          spinner: {
            color: themeColorAccent,
            size: "large",
          },
        },
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("updates.requestFailed"));
      setActionStatus("idle");
    }
  };

  const checkForUpdates = async () => {
    if (!isSupported) {
      setMessage(statusText);
      return;
    }

    try {
      setActionStatus("checking");
      setMessage(null);
      const result = await Updates.checkForUpdateAsync();

      if (result.isAvailable || result.isRollBackToEmbedded) {
        setActionStatus("downloading");
        const fetchResult = await Updates.fetchUpdateAsync();
        if (fetchResult.isNew || fetchResult.isRollBackToEmbedded) {
          setMessage(t("updates.downloaded"));
        } else {
          setMessage(t("updates.noNewDownload"));
        }
      } else {
        setMessage(t("updates.noneAvailable"));
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("updates.requestFailed"));
    }
    setActionStatus("idle");
  };

  if (mode === "banner") {
    if (!updates.isUpdatePending) {
      return null;
    }

    return <UpdateToast key={downloadedUpdateId} onRestart={restartApp} />;
  }

  return (
    <UpdateSettingsCard
      updates={updates}
      isBusy={isBusy}
      statusText={statusText}
      notAvailable={notAvailable}
      isSupported={isSupported}
      actionStatus={actionStatus}
      onCheck={checkForUpdates}
      onRestart={restartApp}
      formatDate={formatDate}
    />
  );
}

function getUpdateStatusText({
  updates,
  actionStatus,
  message,
  t,
}: {
  updates: ReturnType<typeof Updates.useUpdates>;
  actionStatus: UpdateActionStatus;
  message: string | null;
  t: ReturnType<typeof useTranslation>["t"];
}): string {
  if (!Updates.isEnabled) return t("updates.disabled");
  if (__DEV__) return t("updates.releaseOnly");
  if (updates.isRestarting || actionStatus === "restarting") return t("updates.restarting");
  if (updates.isDownloading || actionStatus === "downloading") return t("updates.downloading");
  if (updates.isChecking || actionStatus === "checking") return t("updates.checking");
  if (message) return message;
  if (updates.isUpdatePending) return t("updates.pending");
  if (updates.isUpdateAvailable) return t("updates.available");
  return t("updates.current");
}

function UpdateToast({ onRestart }: { onRestart: () => void }): null {
  const { t } = useTranslation();
  const { toast } = useToast();
  const restartRef = useRef(onRestart);
  const title = t("updates.ready");
  const description = t("updates.readyDescription");
  const restartLabel = t("updates.restart");

  useEffect(() => {
    restartRef.current = onRestart;
  }, [onRestart]);

  useEffect(() => {
    const id = toast.show({
      variant: "info",
      placement: "top",
      label: title,
      description,
      actionLabel: restartLabel,
      onActionPress: () => restartRef.current(),
      closable: true,
      duration: 0,
    });
    return () => toast.hide(id);
  }, [description, restartLabel, title, toast]);

  return null;
}

function UpdateSettingsCard({
  updates,
  isBusy,
  statusText,
  notAvailable,
  isSupported,
  actionStatus,
  onCheck,
  onRestart,
  formatDate,
}: {
  updates: ReturnType<typeof Updates.useUpdates>;
  isBusy: boolean;
  statusText: string;
  notAvailable: string;
  isSupported: boolean;
  actionStatus: UpdateActionStatus;
  onCheck: () => void;
  onRestart: () => void;
  formatDate: (value?: Date | null) => string;
}): JSX.Element {
  const { t } = useTranslation();
  const mutedColor = useCSSVariable("--color-muted-foreground") as string;
  const pending = updates.isUpdatePending;
  const downloading = updates.isDownloading || actionStatus === "downloading";
  const checking = updates.isChecking || actionStatus === "checking";
  const restarting = updates.isRestarting || actionStatus === "restarting";
  const title = getSettingsTitle({ isSupported, restarting, downloading, checking, pending, t });
  const progress = updates.downloadProgress ?? undefined;

  return (
    <View className="gap-6">
      <Card>
        <Card.Header>
          <View className="flex-row items-start gap-4">
            <AppIcon
              icon={
                !isSupported
                  ? AppIcons.informationCircle
                  : pending
                    ? AppIcons.checkmarkCircle
                    : AppIcons.cloudDownload
              }
              size={28}
              color={mutedColor}
            />
            <View className="flex-1 gap-2">
              <Card.Title>{title}</Card.Title>
              <Card.Description accessibilityLiveRegion="polite">{statusText}</Card.Description>
            </View>
          </View>
        </Card.Header>
        {isBusy ? (
          <UpdateProgress title={title} progress={progress} downloading={downloading} />
        ) : null}
        <UpdateActions {...{ isSupported, pending, isBusy, onRestart, onCheck, title }} />
      </Card>
      <Accordion variant="bordered">
        <Accordion.Item value="build-details">
          <Accordion.Trigger>
            <Accordion.Title>{t("updates.buildDetails")}</Accordion.Title>
            <Accordion.Indicator />
          </Accordion.Trigger>
          <Accordion.Content>
            <Frame variant="plain">
              <Frame.Panel>
                <UpdateMetaRow
                  label={t("updates.channel")}
                  value={updates.currentlyRunning.channel ?? notAvailable}
                />
                <UpdateMetaRow
                  label={t("updates.runtime")}
                  value={updates.currentlyRunning.runtimeVersion ?? notAvailable}
                />
                <UpdateMetaRow
                  label={t("updates.currentUpdate")}
                  value={shortId(updates.currentlyRunning.updateId, notAvailable)}
                />
                <UpdateMetaRow
                  label={t("updates.created")}
                  value={formatDate(updates.currentlyRunning.createdAt)}
                />
              </Frame.Panel>
            </Frame>
          </Accordion.Content>
        </Accordion.Item>
      </Accordion>
    </View>
  );
}

function UpdateMetaRow({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <Frame.Row>
      <Frame.Content>
        <Frame.Description>{label}</Frame.Description>
        <Frame.Title numberOfLines={3}>{value}</Frame.Title>
      </Frame.Content>
    </Frame.Row>
  );
}

function getSettingsTitle({
  isSupported,
  restarting,
  downloading,
  checking,
  pending,
  t,
}: {
  isSupported: boolean;
  restarting: boolean;
  downloading: boolean;
  checking: boolean;
  pending: boolean;
  t: ReturnType<typeof useTranslation>["t"];
}): string {
  return !isSupported
    ? t("updates.unavailableTitle")
    : restarting
      ? t("updates.restarting")
      : downloading
        ? t("updates.downloading")
        : checking
          ? t("updates.checking")
          : pending
            ? t("updates.ready")
            : t("updates.statusTitle");
}

function UpdateProgress({
  title,
  progress,
  downloading,
}: {
  title: string;
  progress?: number;
  downloading: boolean;
}) {
  return (
    <Card.Content>
      <Progress
        label={title}
        value={typeof progress === "number" ? Math.max(0, Math.min(100, progress * 100)) : 0}
        indeterminate={!downloading || typeof progress !== "number"}
        showValueLabel={downloading && typeof progress === "number"}
      />
    </Card.Content>
  );
}

function UpdateActions({
  isSupported,
  pending,
  isBusy,
  onRestart,
  onCheck,
  title,
}: {
  isSupported: boolean;
  pending: boolean;
  isBusy: boolean;
  onRestart: () => void;
  onCheck: () => void;
  title: string;
}) {
  const { t } = useTranslation();
  return (
    <>
      {isSupported ? (
        <Card.Footer className="flex-col items-stretch gap-3">
          {pending ? (
            <Typography type="body-sm" muted>
              {t("updates.readyDescription")}
            </Typography>
          ) : null}
          <Button loading={isBusy} disabled={isBusy} onPress={pending ? onRestart : onCheck}>
            {isBusy ? title : pending ? t("updates.restartInstall") : t("updates.checkAction")}
          </Button>
        </Card.Footer>
      ) : (
        <Card.Content>
          <Alert variant="info">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Description>{t("updates.releaseHint")}</Alert.Description>
            </Alert.Content>
          </Alert>
        </Card.Content>
      )}
    </>
  );
}
