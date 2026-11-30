import { BottomSheet, Dialog, Typography } from "panelui-native";
import type { Beneficiary, Fees } from "@/api/endpoints/finance";
import { useTranslation } from "@/stores/use-locale";
import { useOverlayPresentation } from "@/hooks/use-overlay-presentation";
import { maskAccount } from "@/utils/payout";
import { PayoutActions, PayoutFees } from "./payout-components";
type Verification = { account: Beneficiary; fees: Fees };
export default function VerificationDialog({
  verification,
  busy,
  close,
  confirm,
}: {
  verification: Verification | null;
  busy: boolean;
  close: () => void;
  confirm: () => void;
}) {
  const { t } = useTranslation();
  const { isPhonePortrait } = useOverlayPresentation();
  const change = (open: boolean) => {
    if (!open && !busy) close();
  };
  const buttons = (
    <PayoutActions
      confirm={t("finance.confirmVerification")}
      cancel={t("common.cancel")}
      busy={busy}
      onCancel={close}
      onConfirm={confirm}
    />
  );
  if (isPhonePortrait)
    return (
      <BottomSheet open={!!verification} onOpenChange={change}>
        <BottomSheet.Content
          className="w-full max-w-2xl self-center"
          dismissible={!busy}
          showClose={!busy}
        >
          <BottomSheet.Header
            title={t("finance.confirmVerification")}
            description={t("finance.verificationQuoteHint")}
          />
          <BottomSheet.Body>
            <VerificationBody verification={verification} />
          </BottomSheet.Body>
          <BottomSheet.Footer>{buttons}</BottomSheet.Footer>
        </BottomSheet.Content>
      </BottomSheet>
    );
  return (
    <Dialog open={!!verification} onOpenChange={change}>
      <Dialog.Content className="w-full max-w-lg gap-4" dismissible={!busy}>
        <Dialog.Title>{t("finance.confirmVerification")}</Dialog.Title>
        <Dialog.Description>{t("finance.verificationQuoteHint")}</Dialog.Description>
        <VerificationBody verification={verification} />
        <Dialog.Footer>{buttons}</Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}
function VerificationBody({ verification }: { verification: Verification | null }) {
  if (!verification) return null;
  return (
    <>
      <Typography weight="semibold">
        {verification.account.disbursement_name} {maskAccount(verification.account.account_number)}
      </Typography>
      <PayoutFees
        fee={verification.fees.fee}
        appFee={verification.fees.app_fee}
        total={verification.fees.total_debit}
      />
    </>
  );
}
