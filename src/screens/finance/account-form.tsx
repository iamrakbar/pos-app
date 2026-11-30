import { useFormSheetKeyboard } from "./use-form-sheet-keyboard";
import { BankFormSkeleton } from "./loading";
import { PayoutActions } from "./payout-components";
import { BottomSheet, Button, Field, Input, Select, Typography } from "panelui-native";
import { ApiError } from "@/api/api-error";
import type { FinanceScope } from "@/api/endpoints/finance";
import { sameFinanceScope } from "@/api/endpoints/finance";
import { useTranslation } from "@/stores/use-locale";
import { FinanceError } from "./shared";
import { useBeneficiaryActions } from "./use-beneficiary-actions";
import VerificationDialog from "./verification-dialog";
export default function AccountForm({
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
  const a = useBeneficiaryActions(scope);
  const locked = a.busy || a.uncertain || !!a.savedAccount;
  const ready =
    a.uncertain ||
    !!a.savedAccount ||
    (!!a.banks.data?.some((bank) => bank.id === a.bank) && /^\d{6,50}$/.test(a.number));
  return (
    <>
      <BottomSheet
        open={open}
        onOpenChange={(next) => {
          if (!next && !a.busy && !a.verification) onClose();
        }}
      >
        <BottomSheet.Content
          className="w-full max-w-2xl self-center"
          style={keyboard.style}
          dismissible={!keyboard.active && !a.busy && !a.verification}
          showClose={!a.busy}
        >
          <BottomSheet.Header title={t("finance.addAccount")} />
          <BottomSheet.Body
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-4 pb-4"
          >
            <FinanceError error={a.error ?? a.banks.error} />
            <BankAccountFields a={a} locked={locked} />
            {a.uncertain ? (
              <Typography type="body-sm" muted>
                {t("finance.accountUncertain")}
              </Typography>
            ) : null}
            {a.verificationUnknown ? (
              <Typography type="body-sm" muted>
                {t("finance.verificationUnknown")}
              </Typography>
            ) : null}
            {a.savedAccount ? (
              <Typography type="body-sm" muted>
                {t("finance.accountSaved")}
              </Typography>
            ) : null}
            {a.banks.isError ? (
              <Button variant="outline" onPress={a.refresh}>
                {t("common.retry")}
              </Button>
            ) : null}
          </BottomSheet.Body>
          <BankAccountActions a={a} ready={ready} onClose={onClose} />
        </BottomSheet.Content>
      </BottomSheet>
      <VerificationDialog
        verification={a.verification}
        busy={a.busy}
        close={() => a.setVerification(null)}
        confirm={() =>
          void a.run(async () => {
            await a.verify();
            if (sameFinanceScope(scope)) onClose();
          })
        }
      />
    </>
  );
}

function BankAccountFields({
  a,
  locked,
}: {
  a: ReturnType<typeof useBeneficiaryActions>;
  locked: boolean;
}) {
  const { t } = useTranslation();
  return (
    <>
      {a.banks.isPending ? (
        <BankFormSkeleton />
      ) : (
        <>
          <Field>
            <Field.Label>{t("finance.bank")}</Field.Label>
            <Select
              value={a.bank}
              onValueChange={a.setBank}
              disabled={locked}
              title={t("finance.bank")}
              placeholder={t("finance.chooseBank")}
              searchable
            >
              {a.banks.data?.map((bank) => (
                <Select.Item key={bank.id} value={bank.id} label={bank.name} />
              ))}
            </Select>
          </Field>
          <Input
            label={t("finance.accountNumber")}
            value={a.number}
            onChangeText={a.setNumber}
            keyboardType="number-pad"
            maxLength={50}
            disabled={locked}
            description={t("finance.leadingZeroes")}
            errorMessage={
              a.error instanceof ApiError ? a.error.errors?.account_number?.join(" ") : undefined
            }
          />
        </>
      )}
    </>
  );
}

function BankAccountActions({
  a,
  ready,
  onClose,
}: {
  a: ReturnType<typeof useBeneficiaryActions>;
  ready: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <BottomSheet.Footer>
      <PayoutActions
        confirm={t(
          a.savedAccount?.is_validated
            ? "finance.done"
            : a.uncertain
              ? "finance.reconcileAccount"
              : a.savedAccount
                ? "finance.verify"
                : "finance.saveAndVerify"
        )}
        cancel={t("common.cancel")}
        busy={a.busy}
        disabled={!ready || a.banks.isPending}
        onCancel={onClose}
        onConfirm={() => (a.savedAccount?.is_validated ? onClose() : void a.run(a.create))}
      />
    </BottomSheet.Footer>
  );
}
