import { useFormSheetKeyboard } from "./use-form-sheet-keyboard";
import BalanceSummary from "./balance-summary";
import { BankFormSkeleton } from "./loading";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { BottomSheet, Button, Card, Field, Input, Select, Typography } from "panelui-native";
import { ApiError } from "@/api/api-error";
import type { FinanceScope } from "@/api/endpoints/finance";
import { useTranslation } from "@/stores/use-locale";
import { useLocalizedNumberInput } from "@/hooks/use-localized-number-input";
import { IDR_NUMBER_FIELD_FORMAT_OPTIONS, RUPIAH_PREFIX } from "@/utils/format";
import { maskAccount } from "@/utils/payout";
import { FinanceError } from "./shared";
import {
  Destination,
  PayoutActions,
  PayoutFees,
  PayoutMoney,
  PayoutSection,
} from "./payout-components";
import { useWithdrawal } from "./use-withdrawal";
type Withdrawal = ReturnType<typeof useWithdrawal>;

export default function CreatePayoutSheet({
  scope,
  open,
  onClose,
}: {
  scope: FinanceScope;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const keyboard = useFormSheetKeyboard(open);
  const router = useRouter();
  const a = useWithdrawal(scope, (id) => {
    onClose();
    router.push({ pathname: "/settings/finance/[id]", params: { id } });
  });
  function dismiss() {
    if (a.busy) return;
    if (a.reviewed && !a.pending) a.setReview(null);
    else onClose();
  }
  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => {
        if (!next && !a.busy) onClose();
      }}
    >
      <BottomSheet.Content
        className="w-full max-w-2xl self-center"
        style={keyboard.style}
        dismissible={!keyboard.active && !a.busy}
        showClose={!a.busy}
      >
        <BottomSheet.Header
          title={t(a.reviewed && !a.pending ? "finance.review" : "finance.createPayout")}
        />
        <BottomSheet.Body
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="gap-4 pb-4"
        >
          <FinanceError error={a.allError} />
          {a.pending ? (
            <Recovery a={a} />
          ) : a.reviewed ? (
            <Review a={a} />
          ) : (
            <WithdrawForm a={a} onClose={onClose} />
          )}
        </BottomSheet.Body>
        {!a.pending ? (
          <BottomSheet.Footer>
            <PayoutActions
              confirm={t(a.reviewed ? "finance.confirmPayout" : "finance.review")}
              cancel={t(a.reviewed ? "finance.back" : "common.cancel")}
              busy={a.busy}
              disabled={!a.validQuote}
              onCancel={dismiss}
              onConfirm={() => (a.reviewed ? void a.submit() : a.setReview(a.reviewSignature))}
            />
          </BottomSheet.Footer>
        ) : null}
      </BottomSheet.Content>
    </BottomSheet>
  );
}
function Recovery({ a }: { a: Withdrawal }) {
  const { t } = useTranslation();
  if (!a.pending) return null;
  return (
    <>
      <Typography muted>{t("finance.recoverHint")}</Typography>
      <PayoutSection>
        <PayoutMoney label={t("finance.amount")} value={a.pending.payload.amount} />
      </PayoutSection>
      {a.pending.payload.notes ? <Typography>{a.pending.payload.notes}</Typography> : null}
      <Button
        loading={a.busy}
        disabled={
          a.busy ||
          a.coolingDown ||
          (a.error instanceof ApiError && a.error.code === "IDEMPOTENCY_KEY_REUSED")
        }
        onPress={() => void a.submit(true)}
      >
        {t("finance.recover")}
      </Button>
    </>
  );
}
function WithdrawForm({ a, onClose }: { a: Withdrawal; onClose: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const amountInput = useLocalizedNumberInput({
    value: a.amountText,
    onChange: (value) => a.edit(() => a.setAmount(value)),
    formatOptions: IDR_NUMBER_FIELD_FORMAT_OPTIONS,
  });
  if (a.accounts.isPending || a.banks.isPending || a.balance.isPending)
    return <BankFormSkeleton variant="withdraw" />;
  return (
    <>
      {a.balance.data ? (
        <BalanceSummary
          balance={
            a.q && !a.quote.isError
              ? { ...a.balance.data, payable_amount: a.q.payable_amount }
              : a.balance.data
          }
        />
      ) : null}
      <Card>
        <Card.Header>
          <Card.Title>{t("finance.createPayout")}</Card.Title>
        </Card.Header>
        <Card.Content className="gap-4">
          {a.eligible.length ? (
            <Field>
              <Field.Label>{t("finance.destination")}</Field.Label>
              <Select
                value={a.accountId}
                onValueChange={(value) => a.edit(() => a.setAccountId(value))}
                placeholder={t("finance.chooseAccount")}
                title={t("finance.destination")}
                disabled={a.busy}
              >
                {a.eligible.map((account) => (
                  <Select.Item
                    key={account.id}
                    value={account.id}
                    label={[
                      account.disbursement_name,
                      maskAccount(account.account_number),
                      account.account_holder,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  />
                ))}
              </Select>
            </Field>
          ) : !a.accounts.isError && !a.banks.isError ? (
            <Field>
              <Field.Label>{t("finance.destination")}</Field.Label>
              <Field.Description>{t("finance.noEligibleAccount")}</Field.Description>
              <Button
                variant="outline"
                onPress={() => {
                  onClose();
                  router.push("/settings/finance/accounts");
                }}
              >
                {t("finance.setupAccount")}
              </Button>
            </Field>
          ) : null}
          <Input
            label={t("finance.amount")}
            {...amountInput.localizedInputProps}
            keyboardType="number-pad"
            disabled={a.busy}
            startContent={<Typography muted>{RUPIAH_PREFIX}</Typography>}
            interactiveContent={false}
            description={t("finance.minimumShort")}
            errorMessage={
              a.error instanceof ApiError ? a.error.errors?.amount?.join(" ") : undefined
            }
          />
          {a.methods.length > 1 ? (
            <Field>
              <Field.Label>{t("finance.method")}</Field.Label>
              <Select
                value={a.method?.value}
                onValueChange={(value) => a.edit(() => a.setMethod(value))}
                disabled={a.busy}
                placeholder={t("finance.chooseMethod")}
                title={t("finance.method")}
              >
                {a.methods.map((method) => (
                  <Select.Item key={method.value} value={method.value} label={method.label} />
                ))}
              </Select>
            </Field>
          ) : null}
          {!a.methods.length && a.balance.data ? (
            <Typography type="body-sm" muted>
              {t("finance.unavailable")}
            </Typography>
          ) : null}
        </Card.Content>
      </Card>
      <WithdrawalQuote a={a} />
    </>
  );
}
function Review({ a }: { a: Withdrawal }) {
  const { t } = useTranslation();
  if (!a.q || !a.account || !a.method || a.amount === null) return null;
  return (
    <>
      <PayoutSection>
        <PayoutMoney label={t("finance.requesting")} value={a.amount} />
      </PayoutSection>
      <Destination
        bank={a.account.disbursement_name}
        number={a.account.account_number}
        holder={a.account.account_holder}
        method={a.method.label}
      />
      <PayoutFees amount={a.amount} fee={a.q.fee} appFee={a.q.app_fee} total={a.q.total_debit} />
      <PayoutSection>
        <PayoutMoney
          label={t("finance.estimatedAfter")}
          value={a.q.payable_amount - a.q.total_debit}
        />
      </PayoutSection>
      <View className="gap-2">
        <Typography type="body-sm" muted>
          {t("finance.reservationHint")}
        </Typography>
        <Typography type="body-sm" muted>
          {t("finance.feesMayChange")}
        </Typography>
      </View>
    </>
  );
}

function WithdrawalQuote({ a }: { a: Withdrawal }) {
  const { t } = useTranslation();
  return (
    <>
      {a.quote.isFetching ? (
        <Typography type="body-sm" muted accessibilityLiveRegion="polite">
          {t("finance.quoting")}
        </Typography>
      ) : null}
      {a.q && !a.quote.isError ? (
        <>
          <PayoutFees fee={a.q.fee} appFee={a.q.app_fee} total={a.q.total_debit} />
          {a.q.total_debit > a.q.payable_amount ? (
            <Typography type="body-sm">{t("finance.insufficient")}</Typography>
          ) : null}
        </>
      ) : null}
      {a.allError ? (
        <Button
          variant="outline"
          onPress={() => {
            a.edit(() => {});
            a.refresh();
            if (a.account && a.method && a.amount !== null) void a.quote.refetch();
          }}
        >
          {t("common.retry")}
        </Button>
      ) : null}
    </>
  );
}
