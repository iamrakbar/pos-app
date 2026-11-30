import { Stack } from "expo-router";
import { useNavigationTheme } from "@/utils/navigation-theme";
import { useTranslation } from "@/stores/use-locale";
export default function FinanceLayout() {
  const theme = useNavigationTheme();
  const { t } = useTranslation();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.foreground,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: t("finance.title") }} />
      <Stack.Screen name="accounts" options={{ title: t("finance.accounts") }} />
      <Stack.Screen name="[id]" options={{ title: t("finance.detail") }} />
    </Stack>
  );
}
