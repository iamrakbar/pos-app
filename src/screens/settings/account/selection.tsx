import SelectionListRow from "@/components/common/selection-list-row";
import { ScrollView, View } from "react-native";
import { Frame, Typography } from "panelui-native";
import { useRouter } from "expo-router";
import { AppIcons } from "@/components/common/app-icons";
import { useAuth } from "@/stores/use-auth";
import { useLocale, useTranslation } from "@/stores/use-locale";

export default function AccountSelection({ kind }: { kind: "language" | "merchant" }) {
  const router = useRouter();
  const { locale, t } = useTranslation();
  const setLocale = useLocale((s) => s.setLocale);
  const merchants = useAuth((s) => s.merchants);
  const role = useAuth((s) => s.user?.role_label || s.user?.role);
  const merchantId = useAuth((s) => s.merchantId);
  const options =
    kind === "language"
      ? [
          { id: "en", name: t("settings.english") },
          { id: "id", name: t("settings.indonesian") },
        ]
      : merchants;
  const selected = kind === "language" ? locale : merchantId;
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="items-center px-4 py-6 pb-10 md:px-6"
    >
      <View className="w-full max-w-3xl">
        <Frame variant="plain">
          <Frame.Panel>
            {options.map((option) => (
              <SelectionListRow
                key={option.id}
                label={option.name}
                description={
                  kind === "merchant" && role ? t("accountHub.accountRole", { role }) : undefined
                }
                icon={kind === "merchant" ? AppIcons.storefront : AppIcons.language}
                checked={selected === option.id}
                onPress={() => {
                  if (kind === "language") setLocale(option.id as "en" | "id");
                  else useAuth.getState().selectMerchant(option.id);
                  router.back();
                }}
              />
            ))}
          </Frame.Panel>
        </Frame>
        {kind === "merchant" ? (
          <Typography type="body-sm" muted className="mt-4">
            {t("accountHub.accessHint")}
          </Typography>
        ) : null}
      </View>
    </ScrollView>
  );
}
