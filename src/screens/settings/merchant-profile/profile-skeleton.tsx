import { useTranslation } from "@/stores/use-locale";
import type { MerchantProfileSection } from "@/utils/merchant-profile";
import { Card, Frame, Skeleton } from "panelui-native";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ROWS = ["first", "second", "third"] as const;

function SkeletonField({ rows = 1, label }: { rows?: number; label?: string }) {
  return (
    <View className="gap-2">
      <Skeleton className="h-4 w-28" label={label} />
      <Skeleton className="w-full rounded-xl" style={{ height: rows > 1 ? rows * 22 + 24 : 48 }} />
    </View>
  );
}

export function CategoryFieldsSkeleton() {
  const { t } = useTranslation();
  return (
    <View className="gap-5">
      <SkeletonField label={t("merchantProfile.loadingOptions")} />
      <SkeletonField />
    </View>
  );
}

function RowSkeleton({ switches = false, count = 3 }: { switches?: boolean; count?: number }) {
  return (
    <Frame variant="plain">
      <Frame.Panel>
        {ROWS.slice(0, count).map((key, index) => (
          <Frame.Row key={key} divided={index > 0}>
            <Frame.Media>
              <Skeleton className="size-6 rounded-md" />
            </Frame.Media>
            <Frame.Content>
              <View className="gap-2 py-1">
                <Skeleton className="h-4 w-2/5" />
                <Skeleton className="h-3 w-3/5" />
              </View>
            </Frame.Content>
            <Frame.Actions>
              <Skeleton className={switches ? "h-7 w-12 rounded-full" : "h-4 w-2 rounded-md"} />
            </Frame.Actions>
          </Frame.Row>
        ))}
      </Frame.Panel>
    </Frame>
  );
}

function OverviewSkeleton() {
  return (
    <>
      <Card>
        <Card.Content className="flex-row items-center gap-4 pt-4">
          <Skeleton className="size-14 rounded-xl" />
          <View className="flex-1 gap-2">
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="h-4 w-1/4" />
          </View>
        </Card.Content>
      </Card>
      <RowSkeleton />
      <RowSkeleton />
      <RowSkeleton count={1} />
    </>
  );
}

function ImageSkeleton() {
  return (
    <>
      <Card>
        <Card.Header>
          <Skeleton className="h-5 w-16" />
        </Card.Header>
        <Card.Content className="flex-row items-center gap-4">
          <Skeleton className="size-20 rounded-xl" />
          <View className="flex-1 gap-3">
            <Skeleton className="h-12 w-36 rounded-xl" />
            <Skeleton className="h-3 w-44" />
          </View>
        </Card.Content>
      </Card>
      <Card>
        <Card.Header className="gap-2">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-4 w-3/5" />
        </Card.Header>
        <Card.Content className="gap-4">
          <View className="w-full max-w-96">
            <Skeleton className="w-full rounded-xl" style={{ aspectRatio: 16 / 9 }} />
          </View>
          <Skeleton className="h-12 w-36 rounded-xl" />
          <Skeleton className="h-3 w-40" />
        </Card.Content>
      </Card>
      <Skeleton className="h-4 w-56" />
    </>
  );
}

function FormSkeleton({ section }: { section: MerchantProfileSection }) {
  if (section === "images") return <ImageSkeleton />;
  if (section === "orders")
    return (
      <>
        <View className="gap-3">
          <Skeleton className="h-4 w-28" />
          <RowSkeleton switches />
        </View>
        <Card>
          <Card.Header className="gap-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-3/5" />
          </Card.Header>
          <Card.Content className="gap-5">
            <SkeletonField />
            <SkeletonField />
          </Card.Content>
        </Card>
      </>
    );
  if (section === "tax")
    return (
      <>
        <Card>
          <Card.Header>
            <Skeleton className="h-5 w-36" />
          </Card.Header>
          <Card.Content className="gap-4">
            <Skeleton className="h-12 w-full rounded-xl" />
            <View className="flex-col gap-4 md:flex-row">
              <View className="flex-1">
                <SkeletonField />
              </View>
              <View className="flex-1">
                <SkeletonField />
              </View>
            </View>
          </Card.Content>
        </Card>
        <RowSkeleton switches count={1} />
      </>
    );
  return (
    <Card>
      <Card.Content className="gap-5 pt-4">
        {section === "terms" ? (
          <SkeletonField rows={6} />
        ) : section === "business" ? (
          <>
            <SkeletonField />
            <SkeletonField rows={4} />
          </>
        ) : (
          <>
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
          </>
        )}
      </Card.Content>
    </Card>
  );
}

export default function ProfileSkeleton({
  section = "overview",
}: {
  section?: MerchantProfileSection | "overview";
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1 bg-background"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t("merchantProfile.loading")}
      accessibilityState={{ busy: true }}
    >
      <ScrollView contentContainerClassName="items-center px-4 py-6 md:px-6" scrollEnabled={false}>
        <View className="w-full max-w-3xl gap-6">
          {section === "overview" ? <OverviewSkeleton /> : <FormSkeleton section={section} />}
        </View>
      </ScrollView>
      {section !== "overview" && section !== "images" && (
        <View
          className="border-t border-border px-4 pt-3 md:px-6"
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        >
          <View className="mx-auto w-full max-w-3xl">
            <Skeleton className="h-12 w-full rounded-xl" />
          </View>
        </View>
      )}
    </View>
  );
}
