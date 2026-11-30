import type { InfiniteData, UseInfiniteQueryResult } from "@tanstack/react-query";
import type { Translate } from "@/locales";
import CreatePayoutSheet from "./withdraw";
import BalanceSummary from "./balance-summary";
import { BalanceSkeleton, PayoutRowsSkeleton } from "./loading";
import { useCallback, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Button, Frame, Spinner, Typography, cn } from "panelui-native";
import { useCSSVariable } from "uniwind";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { readSubmission } from "@/services/payout-submission";
import {
  financeApi,
  financeKey,
  type FinanceScope,
  type History,
  type Payout,
} from "@/api/endpoints/finance";
import { useTranslation } from "@/stores/use-locale";
import { formatDate, formatRupiah } from "@/utils/format";
import { maskAccount, nextPayoutPage, uniquePayouts } from "@/utils/payout";
import { FinanceGate, FinanceError, useFinanceError, useVisibleFinanceRefresh } from "./shared";
import { PayoutFab, PayoutStatus } from "./payout-components";
export default function FinanceOverview() {
  return <FinanceGate>{(scope) => <Overview scope={scope} />}</FinanceGate>;
}
function Overview({ scope }: { scope: FinanceScope }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [sheet, setSheet] = useState({ open: false, instance: 0 });
  const openSheet = () => setSheet((previous) => ({ open: true, instance: previous.instance + 1 }));
  const muted = useCSSVariable("--color-muted-foreground") as string;
  const [pending, setPending] = useState(() => readSubmission(scope));
  const balance = useQuery({
    queryKey: [...financeKey(scope), "balance"],
    queryFn: ({ signal }) => financeApi.balance(scope, signal),
    retry: false,
  });
  const history = useInfiniteQuery({
    queryKey: [...financeKey(scope), "history"],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => financeApi.history(scope, pageParam, signal),
    getNextPageParam: (response) => nextPayoutPage(response.meta),
    retry: false,
  });
  const { refetch: refetchBalance } = balance;
  const { refetch: refetchHistory } = history;
  const refresh = useCallback(() => {
    setPending(readSubmission(scope));
    void refetchBalance({ cancelRefetch: false });
    void refetchHistory({ cancelRefetch: false });
  }, [refetchBalance, refetchHistory, scope]);
  useVisibleFinanceRefresh(refresh);
  const error = balance.error ?? history.error;
  useFinanceError(scope, error);
  const rows = uniquePayouts(history.data?.pages.flatMap((page) => page.data) ?? []);
  return (
    <View className="flex-1 bg-background">
      <FlatList
        className="flex-1"
        contentContainerClassName="pt-6 pb-safe-offset-28"
        data={rows}
        keyExtractor={(item) => item.id}
        refreshing={balance.isRefetching || (history.isRefetching && !history.isFetchingNextPage)}
        onRefresh={refresh}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (history.hasNextPage && !history.isFetching && !history.isFetchNextPageError)
            void history.fetchNextPage();
        }}
        ListHeaderComponent={
          <ContentWidth>
            <View className="gap-6 pb-4">
              <FinanceError
                error={balance.error ?? (history.isFetchNextPageError ? null : history.error)}
              />
              {balance.data ? (
                <BalanceSummary balance={balance.data} />
              ) : balance.isPending ? (
                <BalanceSkeleton />
              ) : null}
              <Frame variant="plain">
                <Frame.Panel>
                  <Frame.Row chevron onPress={() => router.push("/settings/finance/accounts")}>
                    <Frame.Media>
                      <AppIcon icon={AppIcons.bank} size={22} color={muted} />
                    </Frame.Media>
                    <Frame.Content>
                      <Frame.Title>{t("finance.accounts")}</Frame.Title>
                    </Frame.Content>
                  </Frame.Row>
                </Frame.Panel>
              </Frame>
              {pending ? (
                <Button variant="outline" onPress={openSheet}>
                  {t("finance.recover")}
                </Button>
              ) : null}
              {balance.data && !balance.data.available_payout_methods.length ? (
                <Typography type="body-sm" muted>
                  {t("finance.unavailable")}
                </Typography>
              ) : null}
              <Typography type="body-sm" weight="semibold">
                {t("finance.history")}
              </Typography>
            </View>
          </ContentWidth>
        }
        renderItem={({ item, index }) => (
          <ContentWidth>
            <HistoryRow
              payout={item}
              first={index === 0}
              last={index === rows.length - 1}
              onPress={() =>
                router.push({ pathname: "/settings/finance/[id]", params: { id: item.id } })
              }
            />
          </ContentWidth>
        )}
        ListEmptyComponent={<EmptyHistory loading={history.isPending} failed={history.isError} />}
        ListFooterComponent={
          <HistoryFooter history={history} t={t} error={error} refresh={refresh} />
        }
      />
      <PayoutFab
        action="withdraw"
        disabled={!pending && !balance.data?.available_payout_methods.length}
        onPress={openSheet}
      />
      {sheet.instance > 0 ? (
        <CreatePayoutSheet
          key={sheet.instance}
          scope={scope}
          open={sheet.open}
          onClose={() => {
            setPending(readSubmission(scope));
            setSheet((previous) => ({ ...previous, open: false }));
          }}
        />
      ) : null}
    </View>
  );
}
function HistoryRow({
  payout,
  first,
  last,
  onPress,
}: {
  payout: Payout;
  first: boolean;
  last: boolean;
  onPress: () => void;
}) {
  const muted = useCSSVariable("--color-muted-foreground") as string;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      testID={`payout-${payout.id}`}
      className={cn(
        "min-h-20 flex-row items-center gap-3 border-border bg-card px-4 py-4",
        first ? "rounded-t-xl" : "",
        last ? "rounded-b-xl" : "border-b"
      )}
    >
      <AppIcon icon={AppIcons.bank} size={22} color={muted} />
      <View className="flex-1 gap-1">
        <Typography type="body-sm" weight="semibold" numberOfLines={1}>
          {payout.beneficiary_bank_name}
        </Typography>
        <Typography type="body-xs" muted>
          {maskAccount(payout.beneficiary_account_number)} · {formatDate(payout.created_at)}
        </Typography>
      </View>
      <View className="max-w-1/2 items-end gap-1">
        <Typography weight="semibold" style={{ fontVariant: ["tabular-nums"] }}>
          {formatRupiah(payout.amount)}
        </Typography>
        <PayoutStatus {...payout.status} />
      </View>
      <AppIcon icon={AppIcons.chevronForward} size={16} color={muted} />
    </Pressable>
  );
}

function ContentWidth({ children }: { children: React.ReactNode }) {
  return (
    <View className="px-4 md:px-6">
      <View className="mx-auto w-full max-w-3xl">{children}</View>
    </View>
  );
}

function HistoryFooter({
  history,
  t,
  error,
  refresh,
}: {
  history: UseInfiniteQueryResult<InfiniteData<History, unknown>, Error>;
  t: Translate;
  error: Error | null;
  refresh: () => void;
}) {
  return (
    <>
      <ContentWidth>
        <View className="gap-3 pt-4">
          {history.isFetchingNextPage ? (
            <View accessibilityLabel={t("finance.loadingMore")} accessibilityRole="progressbar">
              <Spinner />
            </View>
          ) : null}
          {history.isFetchNextPageError ? (
            <>
              <FinanceError error={history.error} />
              <Button variant="outline" onPress={() => void history.fetchNextPage()}>
                {t("common.retry")}
              </Button>
            </>
          ) : null}
          {error && !history.isFetchNextPageError ? (
            <Button variant="outline" onPress={refresh}>
              {t("common.retry")}
            </Button>
          ) : null}
        </View>
      </ContentWidth>
    </>
  );
}

function EmptyHistory({ loading, failed }: { loading: boolean; failed: boolean }) {
  const { t } = useTranslation();
  return loading ? (
    <ContentWidth>
      <PayoutRowsSkeleton />
    </ContentWidth>
  ) : !failed ? (
    <ContentWidth>
      <Typography muted>{t("finance.emptyHistory")}</Typography>
    </ContentWidth>
  ) : null;
}
