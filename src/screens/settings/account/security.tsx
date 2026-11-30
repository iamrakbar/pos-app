import type { Translate } from "@/locales";
import type { Dispatch, SetStateAction } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import SignOutButton from "@/components/common/sign-out-button";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { formatDateTime } from "@/utils/format";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Button, Spinner, Typography, Frame, Alert, Badge, Select, Card } from "panelui-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import * as auth from "@/api/endpoints/auth";
import { useAuth } from "@/stores/use-auth";
import { useTranslation } from "@/stores/use-locale";
import AccountActionForm from "@/components/common/account-action-form";
import ConfirmationDialog from "@/components/common/confirmation-dialog";
import RequestError from "@/components/common/request-error";
import { getErrorMessage } from "@/api/api-error";
import type { MerchantSession } from "@/api/auth-contracts";

type Action = "password" | "email" | "sessions" | "deletion" | null;
export default function AccountSecurityScreen() {
  const { t } = useTranslation();
  const merchants = useAuth((s) => s.merchants);
  const merchantId = useAuth((s) => s.merchantId);
  const user = useAuth((s) => s.user);
  const { action: requestedAction } = useLocalSearchParams<{ action?: string }>();
  const initialAction = ["password", "email", "sessions", "deletion"].includes(
    requestedAction ?? ""
  )
    ? (requestedAction as Action)
    : null;
  const [action, setAction] = useState<Action>(initialAction);
  const [completed, setCompleted] = useState(false);
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [confirm, setConfirm] = useState<MerchantSession | "all" | null>(null);
  const sessions = useQuery({
    queryKey: ["account-sessions"],
    queryFn: async () => (await auth.getSessions()).data,
    enabled: action === "sessions",
  });
  const deletion = useQuery({
    queryKey: ["account-deletion"],
    queryFn: async () => (await auth.getAccountDeletion()).data,
    enabled: action === "deletion",
  });
  const execute = async (fn: () => Promise<unknown>, success?: string) => {
    setPending(true);
    setNotice("");
    await (async () => {
      try {
        await fn();
        if (success) setNotice(success);
      } catch (error) {
        setNotice(getErrorMessage(error));
      }
    })().finally(() => setPending(false));
  };
  const clearIfCurrent = async (operation: () => Promise<unknown>) => {
    const version = useAuth.getState().sessionVersion;
    await operation();
    if (useAuth.getState().sessionVersion === version) useAuth.getState().logout();
  };
  const openPublicDeletionPage = () =>
    execute(async () => {
      const url = deletion.data?.web_url;
      if (!url || new URL(url).protocol !== "https:") throw new Error(t("accountAuth.invalidLink"));
      await Linking.openURL(url);
    });
  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-4 py-6 pb-10 md:px-6 items-center"
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
    >
      <Stack.Screen
        options={{
          title:
            initialAction === "sessions"
              ? t("accountHub.devicesTitle")
              : initialAction
                ? t(`accountAuth.${initialAction}`)
                : t("accountAuth.security"),
        }}
      />
      <View className="w-full max-w-3xl gap-6">
        {!initialAction ? (
          <View className="gap-6">
            <View className="gap-2">
              <Typography muted>{user?.email ?? ""}</Typography>
            </View>
            <View className="gap-3">
              {user?.email_verified === false ? (
                <View className="gap-3">
                  <Typography>{t("accountAuth.verifyPrompt")}</Typography>
                  <Button
                    variant="outline"
                    disabled={pending}
                    loading={pending}
                    onPress={() =>
                      void execute(auth.resendVerification, t("accountAuth.verificationSent"))
                    }
                  >
                    {t("accountAuth.resendVerification")}
                  </Button>
                </View>
              ) : null}
              {(["password", "email", "sessions", "deletion"] as const).map((item) => (
                <Button
                  key={item}
                  variant={action === item ? "secondary" : "ghost"}
                  disabled={pending}
                  onPress={() => {
                    setAction(item);
                    setNotice("");
                  }}
                >
                  {t(`accountAuth.${item}`)}
                </Button>
              ))}
              <Select
                value={merchantId ?? undefined}
                placeholder={t("accountAuth.chooseMerchant")}
                title={t("accountAuth.chooseMerchant")}
                onValueChange={(id) => useAuth.getState().selectMerchant(id)}
                presentation="sheet"
                disabled={merchants.length === 0}
              >
                {merchants.map((merchant) => (
                  <Select.Item key={merchant.id} value={merchant.id} label={merchant.name} />
                ))}
              </Select>
            </View>
          </View>
        ) : null}
        {notice ? (
          <Alert variant={completed ? "success" : "info"} accessibilityRole="alert">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Description>{notice}</Alert.Description>
            </Alert.Content>
          </Alert>
        ) : null}
        {action === "password" ? (
          <Card>
            <Card.Header>
              <Card.Description>{t("accountAuth.passwordDescription")}</Card.Description>
            </Card.Header>
            <Card.Content className="gap-6">
              <AccountActionForm
                fields={[
                  { name: "current_password", label: "accountAuth.currentPassword", secret: true },
                  { name: "password", label: "accountAuth.newPassword", secret: true },
                  {
                    name: "password_confirmation",
                    label: "accountAuth.confirmPassword",
                    secret: true,
                  },
                ]}
                submitLabel={t("accountAuth.password")}
                onSubmit={(v) =>
                  clearIfCurrent(() =>
                    auth.changePassword({
                      current_password: v.current_password ?? "",
                      password: v.password ?? "",
                      password_confirmation: v.password_confirmation ?? "",
                    })
                  )
                }
                onSuccess={() => undefined}
              />
            </Card.Content>
          </Card>
        ) : null}
        <EmailChange
          action={action}
          completed={completed}
          t={t}
          user={user}
          setCompleted={setCompleted}
          setNotice={setNotice}
        />
        <AccountSessions
          action={action}
          t={t}
          sessions={sessions}
          pending={pending}
          setConfirm={setConfirm}
        />
        <AccountDeletion
          action={action}
          t={t}
          deletion={deletion}
          completed={completed}
          setCompleted={setCompleted}
          setNotice={setNotice}
          openPublicDeletionPage={openPublicDeletionPage}
        />
      </View>
      <RevokeSessionDialog
        confirm={confirm}
        pending={pending}
        setConfirm={setConfirm}
        t={t}
        execute={execute}
        clearIfCurrent={clearIfCurrent}
        sessions={sessions}
      />
    </KeyboardAwareScrollView>
  );
}

function AccountSessions({
  action,
  t,
  sessions,
  pending,
  setConfirm,
}: {
  action: Action;
  t: Translate;
  sessions: UseQueryResult<App.Data.Merchant.Auth.MerchantSessionData[], Error>;
  pending: boolean;
  setConfirm: Dispatch<SetStateAction<App.Data.Merchant.Auth.MerchantSessionData | "all" | null>>;
}) {
  return (
    <>
      {action === "sessions" ? (
        <View className="gap-6">
          <View className="gap-2">
            <Typography muted>{t("accountHub.sessionsIntro")}</Typography>
          </View>
          <View className="gap-6">
            {sessions.isPending ? (
              <Spinner />
            ) : sessions.isError ? (
              <RequestError error={sessions.error} onRetry={() => void sessions.refetch()} />
            ) : (
              <Frame variant="plain">
                <Frame.Panel>
                  {sessions.data?.map((session) => (
                    <Frame.Row key={session.id}>
                      <Frame.Media>
                        <AppIcon
                          icon={session.is_current ? AppIcons.desktop : AppIcons.personCircle}
                          size={22}
                        />
                      </Frame.Media>
                      <Frame.Content>
                        <Frame.Title numberOfLines={3}>
                          {session.user_agent || t("accountAuth.unknownDevice")}
                        </Frame.Title>
                        {session.is_current ? (
                          <Badge variant="info" className="self-start">
                            {t("accountAuth.currentDevice")}
                          </Badge>
                        ) : null}
                        {session.last_seen_at ? (
                          <Frame.Description>
                            {formatDateTime(session.last_seen_at)}
                          </Frame.Description>
                        ) : null}
                      </Frame.Content>
                      <Frame.Actions>
                        {session.is_current ? (
                          <SignOutButton disabled={pending} onPress={() => setConfirm(session)}>
                            {t("accountAuth.revoke")}
                          </SignOutButton>
                        ) : (
                          <Button
                            variant="ghost"
                            disabled={pending}
                            onPress={() => setConfirm(session)}
                          >
                            {t("accountAuth.revoke")}
                          </Button>
                        )}
                      </Frame.Actions>
                    </Frame.Row>
                  ))}
                </Frame.Panel>
              </Frame>
            )}
            <Typography type="body-sm" muted>
              {t("accountHub.otherSessionsStay")}
            </Typography>
            <SignOutButton
              disabled={pending || sessions.isPending || sessions.isError}
              onPress={() => setConfirm("all")}
            >
              {t("accountAuth.signOutEverywhere")}
            </SignOutButton>
          </View>
        </View>
      ) : null}
    </>
  );
}
function AccountDeletion({
  action,
  t,
  deletion,
  completed,
  setCompleted,
  setNotice,
  openPublicDeletionPage,
}: {
  action: Action;
  t: Translate;
  deletion: UseQueryResult<App.Data.Merchant.Auth.MerchantAccountDeletionData, Error>;
  completed: boolean;
  setCompleted: Dispatch<SetStateAction<boolean>>;
  setNotice: Dispatch<SetStateAction<string>>;
  openPublicDeletionPage: () => Promise<void>;
}) {
  if (action !== "deletion") return null;
  return (
    <>
      <View className="gap-6">
        <View className="gap-2">
          <Typography muted>{t("accountAuth.deletionDescription")}</Typography>
        </View>
        <View className="gap-6">
          {deletion.isPending ? (
            <Spinner />
          ) : deletion.isError ? (
            <RequestError error={deletion.error} onRetry={() => void deletion.refetch()} />
          ) : (
            <>
              <DeletionPending visible={Boolean(deletion.data.requested_at) || completed} t={t} />
              {deletion.data.blocking_merchants.length ? (
                <>
                  <Alert variant="info">
                    <Alert.Indicator />
                    <Alert.Content>
                      <Alert.Title>{t("accountHub.transferFirst")}</Alert.Title>
                      <Alert.Description>{t("accountAuth.ownershipBlocked")}</Alert.Description>
                    </Alert.Content>
                  </Alert>
                  {deletion.data.blocking_merchants.map((merchant) => (
                    <Frame variant="plain" key={merchant.id}>
                      <Frame.Panel>
                        <Frame.Row>
                          <Frame.Media>
                            <AppIcon icon={AppIcons.storefront} size={22} />
                          </Frame.Media>
                          <Frame.Content>
                            <Frame.Title>{merchant.name}</Frame.Title>
                            <Frame.Description>
                              {t("accountHub.transferOwnership")}
                            </Frame.Description>
                          </Frame.Content>
                        </Frame.Row>
                      </Frame.Panel>
                    </Frame>
                  ))}
                </>
              ) : !deletion.data.requested_at && !completed ? (
                <Card>
                  <Card.Content className="gap-6">
                    <AccountActionForm
                      destructive
                      fields={[
                        {
                          name: "current_password",
                          label: "accountAuth.currentPassword",
                          secret: true,
                        },
                      ]}
                      submitLabel={t("accountAuth.requestDeletion")}
                      onSubmit={(v) =>
                        auth.requestAccountDeletion({
                          current_password: v.current_password ?? "",
                        })
                      }
                      onSuccess={() => {
                        setCompleted(true);
                        setNotice("");
                      }}
                    />
                  </Card.Content>
                </Card>
              ) : null}
              <Button variant="outline" onPress={() => void openPublicDeletionPage()}>
                {t("accountAuth.publicDeletionPage")}
                <AppIcon icon={AppIcons.open} size={18} />
              </Button>
            </>
          )}
        </View>
      </View>
    </>
  );
}

function RevokeSessionDialog({
  confirm,
  pending,
  setConfirm,
  t,
  execute,
  clearIfCurrent,
  sessions,
}: {
  confirm: App.Data.Merchant.Auth.MerchantSessionData | "all" | null;
  pending: boolean;
  setConfirm: Dispatch<SetStateAction<App.Data.Merchant.Auth.MerchantSessionData | "all" | null>>;
  t: Translate;
  execute: (fn: () => Promise<unknown>, success?: string) => Promise<void>;
  clearIfCurrent: (operation: () => Promise<unknown>) => Promise<void>;
  sessions: UseQueryResult<App.Data.Merchant.Auth.MerchantSessionData[], Error>;
}) {
  return (
    <>
      <ConfirmationDialog
        confirmIntent={
          confirm === "all" || (confirm !== null && confirm.is_current) ? "signOut" : "destructive"
        }
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open && !pending) setConfirm(null);
        }}
        title={t(confirm === "all" ? "accountAuth.signOutEverywhere" : "accountAuth.revoke")}
        description={t("accountAuth.revokeDescription")}
        confirmLabel={t("common.confirm")}
        disabled={pending}
        onConfirm={() =>
          void execute(async () => {
            if (!confirm) return;
            if (confirm === "all") await clearIfCurrent(auth.revokeAllSessions);
            else if (confirm.is_current) await clearIfCurrent(() => auth.revokeSession(confirm.id));
            else {
              await auth.revokeSession(confirm.id);
              await sessions.refetch();
            }
            setConfirm(null);
          })
        }
      />
    </>
  );
}

function EmailChange({
  action,
  completed,
  t,
  user,
  setCompleted,
  setNotice,
}: {
  action: Action;
  completed: boolean;
  t: Translate;
  user: App.Data.Merchant.Auth.MerchantUserProfileData | null;
  setCompleted: Dispatch<SetStateAction<boolean>>;
  setNotice: Dispatch<SetStateAction<string>>;
}) {
  return (
    <>
      {action === "email" && !completed ? (
        <Card>
          <Card.Header>
            <Card.Description>{t("accountAuth.emailDescription")}</Card.Description>
          </Card.Header>
          <Card.Content className="gap-6">
            <View className="gap-1">
              <Typography type="body-sm" muted>
                {t("accountHub.currentEmail")}
              </Typography>
              <Typography weight="medium">{user?.email}</Typography>
            </View>
            <AccountActionForm
              fields={[
                { name: "email", label: "accountAuth.newEmail", keyboard: "email-address" },
                { name: "current_password", label: "accountAuth.currentPassword", secret: true },
              ]}
              submitLabel={t("accountHub.sendConfirmation")}
              onSubmit={(v) =>
                auth.changeEmail({
                  email: v.email?.trim() ?? "",
                  current_password: v.current_password ?? "",
                })
              }
              onSuccess={() => {
                setCompleted(true);
                setNotice(t("accountAuth.emailPending"));
              }}
            />
            <Typography type="body-sm" muted>
              {t("accountHub.emailBrowserHint")}
            </Typography>
          </Card.Content>
        </Card>
      ) : null}
    </>
  );
}
function DeletionPending({ visible, t }: { visible: boolean; t: Translate }) {
  if (!visible) return null;
  return (
    <Alert variant="success">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Description>{t("accountAuth.deletionPending")}</Alert.Description>
      </Alert.Content>
    </Alert>
  );
}
