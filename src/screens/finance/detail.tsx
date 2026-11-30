import { PayoutDetailSkeleton } from "./loading";
import { useCallback, useEffect, useRef } from "react";
import { Stack, useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Typography } from "panelui-native";
import { useCSSVariable } from "uniwind";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { financeApi, financeKey, type FinanceScope, type Payout } from "@/api/endpoints/finance";
import { useTranslation } from "@/stores/use-locale";
import { isTerminalPayout } from "@/utils/payout";
import { formatDateTime } from "@/utils/format";
import {
  FinanceGate,
  FinanceError,
  Page,
  useFinanceError,
  useVisibleFinanceRefresh,
} from "./shared";
import {
  Destination,
  PayoutFees,
  PayoutMoney,
  PayoutSection,
  PayoutStatus,
  PayoutValue,
} from "./payout-components";
export default function PayoutDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <FinanceGate>{(scope) => <Detail scope={scope} id={id} />}</FinanceGate>;
}
function Detail({ scope, id }: { scope: FinanceScope; id: string }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const muted = useCSSVariable("--color-muted-foreground") as string;
  const detail = useQuery({
    queryKey: [...financeKey(scope), "detail", id],
    queryFn: ({ signal }) => financeApi.detail(scope, id, signal),
    retry: false,
  });
  const { refetch } = detail;
  const refresh = useCallback(() => {
    void refetch({ cancelRefetch: false });
  }, [refetch]);
  const stop = useCallback(() => {
    void client.cancelQueries({ queryKey: [...financeKey(scope), "detail", id] });
  }, [client, scope, id]);
  useVisibleFinanceRefresh(
    refresh,
    !!detail.data && !isTerminalPayout(detail.data.status.value),
    stop
  );
  useFinanceError(scope, detail.error);
  const previous = useRef<string | null>(null);
  const status = detail.data?.status.value;
  useEffect(() => {
    if (status && isTerminalPayout(status) && previous.current !== status) {
      void client.invalidateQueries({ queryKey: [...financeKey(scope), "balance"] });
      void client.invalidateQueries({ queryKey: [...financeKey(scope), "history"] });
    }
    previous.current = status ?? null;
  }, [status, client, scope]);
  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Button
              variant="ghost"
              size="icon"
              className="min-h-12 min-w-12"
              disabled={detail.isFetching}
              accessibilityLabel={t("finance.refresh")}
              onPress={refresh}
            >
              <AppIcon icon={AppIcons.refresh} size={22} color={muted} />
            </Button>
          ),
        }}
      />
      <Page refresh={refresh} refreshing={detail.isRefetching}>
        <FinanceError error={detail.error} />
        {detail.isPending ? <PayoutDetailSkeleton /> : null}
        {detail.data ? <PayoutReceipt payout={detail.data} /> : null}
        {detail.isError ? (
          <Button variant="outline" onPress={refresh}>
            {t("common.retry")}
          </Button>
        ) : null}
      </Page>
    </>
  );
}
function PayoutReceipt({ payout: p }: { payout: Payout }) {
  const { t } = useTranslation();
  return (
    <>
      <PayoutSection>
        <PayoutMoney label={t("finance.amount")} value={p.amount} />
        <PayoutValue label={t("finance.status")} value={<PayoutStatus {...p.status} />} />
        <PayoutValue label={t("finance.created")} value={formatDateTime(p.created_at)} />
      </PayoutSection>
      {!isTerminalPayout(p.status.value) ? (
        <Typography type="body-sm" muted>
          {t(p.status.value === "under_review" ? "finance.reconciliation" : "finance.reserved")}
        </Typography>
      ) : p.status.value !== "disbursed" ? (
        <Typography type="body-sm" muted>
          {t("finance.unpaid")}
        </Typography>
      ) : null}
      <Destination
        bank={p.beneficiary_bank_name}
        number={p.beneficiary_account_number}
        holder={p.beneficiary_account_holder}
      />
      <PayoutFees
        amount={p.amount}
        fee={p.fee}
        appFee={p.app_fee}
        total={p.amount + p.fee + p.app_fee}
      />
      <PayoutSection title={t("finance.referenceTitle")}>
        <PayoutValue label={t("finance.method")} value={p.payout_method.label} />
        {p.reference_no ? (
          <PayoutValue label={t("finance.reference")} value={p.reference_no} stacked />
        ) : null}
        {p.manual_transfer_reference ? (
          <PayoutValue
            label={t("finance.bankReference")}
            value={p.manual_transfer_reference}
            stacked
          />
        ) : null}
      </PayoutSection>
      <PayoutSection title={t("finance.balanceTitle")}>
        <PayoutMoney label={t("finance.balanceBefore")} value={p.balance_before} />
        <PayoutMoney label={t("finance.balanceAfter")} value={p.balance_after} />
      </PayoutSection>
      {p.notes ? (
        <PayoutSection>
          <PayoutValue label={t("finance.notes")} value={p.notes} stacked />
        </PayoutSection>
      ) : null}
      {p.rejection_message ? <Typography type="body-sm">{p.rejection_message}</Typography> : null}
    </>
  );
}
