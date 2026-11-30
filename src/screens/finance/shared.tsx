import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AppState, RefreshControl, View } from "react-native";
import { Redirect, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { Alert } from "panelui-native";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/stores/use-auth";
import { useTranslation } from "@/stores/use-locale";
import type { TranslationKey } from "@/locales";
import { ApiError, getErrorMessage } from "@/api/api-error";
import { canAccessFinance, financeKey, type FinanceScope } from "@/api/endpoints/finance";

export function FinanceGate({ children }: { children: (scope: FinanceScope) => ReactNode }) {
  const auth = useAuth();
  const scope = useMemo(
    () => ({
      account: auth.user?.id ?? "",
      merchant: auth.merchantId ?? "",
      version: auth.sessionVersion,
    }),
    [auth.user?.id, auth.merchantId, auth.sessionVersion]
  );
  if (!auth.validated || !auth.user || !auth.merchantId || !canAccessFinance(auth.user.role))
    return <Redirect href="/settings" />;
  return (
    <View key={JSON.stringify(scope)} className="flex-1">
      {children(scope)}
    </View>
  );
}
export function useFinanceError(scope: FinanceScope, error: unknown) {
  const client = useQueryClient();
  const forbidden = error instanceof ApiError && error.status === 403;
  useEffect(() => {
    if (!forbidden) return;
    void client.cancelQueries({ queryKey: financeKey(scope) });
    client.removeQueries({ queryKey: financeKey(scope) });
    // Force membership validation before any further merchant request.
    useAuth.setState({ validated: false });
  }, [forbidden, client, scope]);
  return forbidden;
}
export function FinanceError({ error }: { error: unknown }) {
  const { t } = useTranslation();
  if (!error) return null;
  const code = error instanceof ApiError ? error.code : undefined;
  const guidanceKeys: Record<string, TranslationKey> = {
    VERIFICATION_RECONCILIATION_REQUIRED: "finance.reconciliation",
    VERIFICATION_RETRY_REQUIRED: "finance.verifyRetry",
    VERIFICATION_FEE_CHANGED: "finance.feeChanged",
    IDEMPOTENCY_KEY_REUSED: "finance.keyConflict",
    IDEMPOTENCY_REQUEST_IN_PROGRESS: "finance.inProgress",
  };
  const key = code ? guidanceKeys[code] : undefined;
  const guidance = key ? t(key) : getErrorMessage(error);
  return (
    <Alert variant="destructive" accessibilityRole="alert">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Description>{guidance}</Alert.Description>
        {error instanceof ApiError && error.errors ? (
          <Alert.Description>
            {Object.entries(error.errors)
              .map(([field, messages]) => `${field}: ${messages.join(" ")}`)
              .join("\n")}
          </Alert.Description>
        ) : null}
      </Alert.Content>
    </Alert>
  );
}
export function Page({
  children,
  refreshing = false,
  refresh,
}: {
  children: ReactNode;
  refreshing?: boolean;
  refresh?: () => void;
}) {
  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
      nestedScrollEnabled
      refreshControl={
        refresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} /> : undefined
      }
      contentContainerClassName="px-4 py-6 pb-safe-offset-6 md:px-6"
    >
      <View className="mx-auto w-full max-w-3xl gap-6">{children}</View>
    </KeyboardAwareScrollView>
  );
}
/** Only visible, foreground detail screens may poll. Resume also fetches immediately. */
export function useVisibleFinanceRefresh(refresh: () => void, poll = false, stop?: () => void) {
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState === "active");
  useFocusEffect(
    useCallback(() => {
      setVisible(true);
      refresh();
      return () => {
        setVisible(false);
        stop?.();
      };
    }, [refresh, stop])
  );
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      setForeground(state === "active");
      if (state === "active" && visible) refresh();
      if (state !== "active") stop?.();
    });
    return () => sub.remove();
  }, [refresh, visible, stop]);
  useEffect(() => {
    if (!visible || !foreground || !poll) return;
    const timer = setInterval(refresh, 15_000);
    return () => clearInterval(timer);
  }, [visible, foreground, poll, refresh]);
  return visible && foreground;
}
