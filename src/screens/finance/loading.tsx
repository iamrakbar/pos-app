import { View } from "react-native";
import { Frame, Skeleton } from "panelui-native";
import { useTranslation } from "@/stores/use-locale";

/** Preserve the shapes of the real rows while their data loads. */
export function BalanceSkeleton() {
  const { t } = useTranslation();
  return (
    <Frame variant="plain">
      <Frame.Panel>
        <Frame.Row>
          <Frame.Media>
            <Skeleton className="size-5 rounded-full" />
          </Frame.Media>
          <Frame.Content>
            <Skeleton className="h-4 w-32" label={t("finance.loading")} />
          </Frame.Content>
          <Frame.Actions>
            <Skeleton className="h-5 w-28" />
          </Frame.Actions>
        </Frame.Row>
        <Frame.Row>
          <Frame.Content>
            <View className="gap-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-3 w-52" />
            </View>
          </Frame.Content>
          <Frame.Actions>
            <Skeleton className="h-4 w-24" />
          </Frame.Actions>
        </Frame.Row>
      </Frame.Panel>
    </Frame>
  );
}
export function PayoutRowsSkeleton({ accounts = false }: { accounts?: boolean }) {
  const { t } = useTranslation();
  return (
    <View accessibilityLabel={t("finance.loading")} accessibilityRole="progressbar">
      <Frame variant="plain">
        <Frame.Panel>
          {["first", "second", "third"].map((key, index) => (
            <Frame.Row key={key} divided={index > 0}>
              <Frame.Media>
                <Skeleton className="size-6 rounded-md" />
              </Frame.Media>
              <Frame.Content>
                <View className="gap-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                  {accounts ? <Skeleton className="h-3 w-2/3" /> : null}
                </View>
              </Frame.Content>
              <Frame.Actions>
                <View className="items-end gap-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-14 rounded-md" />
                  {accounts ? <Skeleton className="size-8 rounded-md" /> : null}
                </View>
              </Frame.Actions>
            </Frame.Row>
          ))}
        </Frame.Panel>
      </Frame>
    </View>
  );
}
export function BankFormSkeleton({ variant = "account" }: { variant?: "account" | "withdraw" }) {
  const { t } = useTranslation();
  return (
    <View
      className="gap-6"
      accessibilityLabel={t("finance.loading")}
      accessibilityRole="progressbar"
    >
      {(variant === "withdraw" ? ["destination", "amount"] : ["bank", "account"]).map((key) => (
        <View key={key} className="gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </View>
      ))}
      <Skeleton className="h-4 w-44" />
    </View>
  );
}

export function PayoutDetailSkeleton() {
  const { t } = useTranslation();
  return (
    <View
      className="gap-6"
      accessibilityLabel={t("finance.loading")}
      accessibilityRole="progressbar"
    >
      {["summary", "destination", "amounts", "reference"].map((section) => (
        <Frame key={section} variant="plain">
          <Frame.Panel>
            {(section === "amounts"
              ? ["amount", "fee", "appFee", "total"]
              : ["primary", "secondary", "tertiary"]
            ).map((row) => (
              <Frame.Row key={row}>
                <Frame.Content>
                  <Skeleton className="h-4 w-28" />
                </Frame.Content>
                <Frame.Actions>
                  <Skeleton className="h-4 w-24" />
                </Frame.Actions>
              </Frame.Row>
            ))}
          </Frame.Panel>
        </Frame>
      ))}
    </View>
  );
}
