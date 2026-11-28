import { AuthLifecycleContext, useAuthLifecycle } from "@/hooks/use-auth-lifecycle";
import { Stack } from "expo-router";
import { ObserveRoot, useObserve } from "expo-observe";
import * as SplashScreen from "expo-splash-screen";
import { NavigationBar } from "expo-navigation-bar";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";

import { PanelUIProvider, Typography } from "panelui-native";
import { type JSX } from "react";
import { Platform, View } from "react-native";
import { useCSSVariable, useUniwind } from "uniwind";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuth, setQueryClientRef } from "@/stores/use-auth";
import { isApiError } from "@/api/api-error";
import { ErrorBoundary } from "@/components/common/error-boundary";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { useNetworkStore } from "@/stores/use-network-store";
import { useTranslation } from "@/stores/use-locale";
import AppUpdateManager from "@/components/common/app-update-manager";
import POSAddOnSheet from "@/screens/pos/add-ons";
import { TrueSheetProvider } from "@lodev09/react-native-true-sheet";
import PanelUIIntegrationScreen from "./panelui-integration";
import NotificationManager from "@/components/common/notification-manager";

import "../global.css";

void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 350, fade: true });

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => isApiError(error) && error.status >= 500 && failureCount < 2,
    },
  },
});

setQueryClientRef(queryClient);

function RootLayout(): JSX.Element {
  const token = useAuth((s) => s.token);
  const isOffline = useNetworkStore((state) => state.isOffline);
  const { t } = useTranslation();
  const warningForeground = useCSSVariable("--color-warning-foreground") as string;
  const hasHydrated = useAuth((s) => s.hasHydrated);
  const { theme } = useUniwind();
  const isDarkMode = theme === "dark";
  const session = !!token;
  const validated = useAuth((s) => s.validated);
  const merchantId = useAuth((s) => s.merchantId);
  const lifecycle = useAuthLifecycle(queryClient);
  const needsGate = session && (!validated || !merchantId);
  const isAppReady = hasHydrated;
  const { markInteractive } = useObserve();

  const handleAppLayout = () => {
    if (isAppReady) {
      SplashScreen.hide();
      markInteractive();
    }
  };

  if (__DEV__ && session && process.env.EXPO_PUBLIC_PANELUI_SPIKE === "1") {
    return (
      <PanelUIProvider>
        <QueryClientProvider client={queryClient}>
          <TrueSheetProvider>
            <View className="flex-1" onLayout={handleAppLayout}>
              <PanelUIIntegrationScreen standalone />
            </View>
          </TrueSheetProvider>
        </QueryClientProvider>
      </PanelUIProvider>
    );
  }

  return (
    <PanelUIProvider>
      <QueryClientProvider client={queryClient}>
        <TrueSheetProvider>
          {Platform.OS === "android" && <NavigationBar style="auto" hidden={false} />}
          <ExpoStatusBar style={isDarkMode ? "light" : "dark"} />
          <ErrorBoundary>
            {isAppReady && (
              <View className="flex-1" onLayout={handleAppLayout}>
                <AuthLifecycleContext.Provider value={lifecycle}>
                  <Stack screenOptions={{ headerShown: false }}>
                    <Stack.Protected guard={session && !needsGate}>
                      <Stack.Screen name="(app)" />
                    </Stack.Protected>
                    <Stack.Protected guard={needsGate}>
                      <Stack.Screen name="merchant-picker" />
                    </Stack.Protected>
                    <Stack.Protected guard={!session}>
                      <Stack.Screen name="(auth)" />
                    </Stack.Protected>
                    <Stack.Protected guard={__DEV__ && session}>
                      <Stack.Screen name="panelui-integration" />
                    </Stack.Protected>
                  </Stack>
                </AuthLifecycleContext.Provider>
                {session && !needsGate ? <POSAddOnSheet /> : null}
                <NotificationManager />
              </View>
            )}
            {isOffline ? (
              <View className="bg-warning/10 px-4 py-2 flex-row items-center gap-2 pb-safe">
                <AppIcon icon={AppIcons.cloudOffline} size={16} color={warningForeground} />
                <View className="flex-1">
                  <Typography type="body-xs" weight="semibold" className="text-warning-foreground">
                    {t("offline.title")}
                  </Typography>
                  <Typography type="body-xs" className="text-warning-foreground" numberOfLines={1}>
                    {t("offline.description")}
                  </Typography>
                </View>
              </View>
            ) : null}
            <AppUpdateManager mode="banner" />
          </ErrorBoundary>
        </TrueSheetProvider>
      </QueryClientProvider>
    </PanelUIProvider>
  );
}

export default ObserveRoot.wrap(RootLayout);
