import { PayoutRowsSkeleton } from "./loading";
import { useState } from "react";
import { View } from "react-native";
import AccountForm from "./account-form";
import { Badge, Button, Dialog, EmptyState, Frame, Typography } from "panelui-native";
import { useCSSVariable } from "uniwind";
import type { Beneficiary, FinanceScope } from "@/api/endpoints/finance";
import { financeApi } from "@/api/endpoints/finance";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { maskAccount } from "@/utils/payout";
import { useTranslation } from "@/stores/use-locale";
import { FinanceGate, FinanceError, Page } from "./shared";
import { PayoutActions, PayoutFab } from "./payout-components";
import { useBeneficiaryActions } from "./use-beneficiary-actions";
import VerificationDialog from "./verification-dialog";
export default function BankAccounts() {
  return <FinanceGate>{(scope) => <Accounts scope={scope} />}</FinanceGate>;
}
function Accounts({ scope }: { scope: FinanceScope }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({ open: false, instance: 0 });
  const actions = useBeneficiaryActions(scope);
  const [deleting, setDeleting] = useState<Beneficiary | null>(null);
  return (
    <View className="flex-1 bg-background">
      <Page
        refresh={actions.refresh}
        refreshing={actions.accounts.isRefetching || actions.banks.isRefetching}
      >
        <FinanceError error={actions.error ?? actions.accounts.error ?? actions.banks.error} />
        {actions.verificationUnknown ? (
          <Typography type="body-sm" muted>
            {t("finance.verificationUnknown")}
          </Typography>
        ) : null}
        {actions.accounts.isPending ? <PayoutRowsSkeleton accounts /> : null}
        {actions.accounts.data?.length === 0 ? (
          <EmptyState variant="card">
            <EmptyState.Header>
              <EmptyState.Media variant="icon">
                <AppIcon icon={AppIcons.bank} size={24} />
              </EmptyState.Media>
              <EmptyState.Title>{t("finance.noAccounts")}</EmptyState.Title>
              <EmptyState.Description>{t("finance.emptyAccounts")}</EmptyState.Description>
            </EmptyState.Header>
          </EmptyState>
        ) : null}
        {actions.accounts.data?.length ? (
          <>
            <Frame variant="plain">
              <Frame.Panel dividers={false}>
                {actions.accounts.data?.map((account) => (
                  <AccountRow
                    key={account.id}
                    account={account}
                    busy={actions.busy}
                    availabilityKnown={!!actions.banks.data}
                    available={
                      !!actions.banks.data?.some((bank) => bank.id === account.disbursement_id)
                    }
                    onVerify={() => void actions.run(() => actions.quoteVerification(account))}
                    onDelete={() => setDeleting(account)}
                  />
                ))}
              </Frame.Panel>
            </Frame>
            <Typography type="body-sm" muted>
              {t("finance.eligibleHint")}
            </Typography>
          </>
        ) : null}
        {actions.accounts.isError || actions.banks.isError ? (
          <Button variant="outline" onPress={actions.refresh}>
            {t("common.retry")}
          </Button>
        ) : null}
        <View className="h-24" />
      </Page>
      <PayoutFab
        action="add"
        disabled={actions.busy}
        onPress={() => setForm((previous) => ({ open: true, instance: previous.instance + 1 }))}
      />
      {form.instance > 0 ? (
        <AccountForm
          key={form.instance}
          scope={scope}
          open={form.open}
          onClose={() => setForm((previous) => ({ ...previous, open: false }))}
        />
      ) : null}
      <VerificationDialog
        verification={actions.verification}
        busy={actions.busy}
        close={() => actions.setVerification(null)}
        confirm={() => void actions.run(actions.verify)}
      />
      <Dialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open && !actions.busy) setDeleting(null);
        }}
      >
        <Dialog.Content className="w-full max-w-lg gap-4">
          <Dialog.Title>{t("finance.deleteAccount")}</Dialog.Title>
          <Dialog.Description>{t("finance.deleteAccountHint")}</Dialog.Description>
          <Dialog.Footer>
            <PayoutActions
              confirm={t("common.delete")}
              cancel={t("common.cancel")}
              destructive
              busy={actions.busy}
              onCancel={() => setDeleting(null)}
              onConfirm={() => {
                const account = deleting;
                if (account)
                  void actions.run(async () => {
                    await financeApi.deleteAccount(scope, account.id);
                    setDeleting(null);
                    await actions.invalidate();
                  });
              }}
            />
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>
    </View>
  );
}
function AccountRow({
  account,
  busy,
  available,
  availabilityKnown,
  onVerify,
  onDelete,
}: {
  account: Beneficiary;
  busy: boolean;
  available: boolean;
  availabilityKnown: boolean;
  onVerify: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const [muted, destructive] = useCSSVariable([
    "--color-muted-foreground",
    "--color-destructive-foreground",
  ]) as [string, string];
  return (
    <Frame.Row align="start">
      <Frame.Media>
        <AppIcon icon={AppIcons.bank} size={22} color={muted} />
      </Frame.Media>
      <Frame.Content>
        <View className="gap-1">
          <Typography weight="semibold" numberOfLines={2}>
            {account.disbursement_name ?? t("finance.bankUnavailable")}
          </Typography>
          <Typography type="body-sm">{maskAccount(account.account_number)}</Typography>
          <Typography type="body-sm" muted>
            {account.account_holder || t("finance.holderUnconfirmed")}
          </Typography>
          {availabilityKnown && !available ? (
            <Typography type="body-xs" muted>
              {t("finance.bankUnavailable")}
            </Typography>
          ) : null}
        </View>
      </Frame.Content>
      <Frame.Actions className="max-w-1/2 flex-col items-end gap-2">
        <Badge
          size="sm"
          className="self-end"
          variant={account.is_validated ? "success" : "warning"}
        >
          {t(account.is_validated ? "finance.verified" : "finance.unverified")}
        </Badge>
        {account.is_default ? (
          <Badge size="sm" variant="secondary" className="self-end">
            {t("finance.defaultAccount")}
          </Badge>
        ) : null}
        <View className="flex-row items-center justify-end gap-2">
          {!account.is_validated && available ? (
            <Button
              variant="outline"
              size="sm"
              className="min-h-12"
              disabled={busy}
              onPress={onVerify}
            >
              {t("finance.verifyShort")}
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="icon"
            className="min-h-12 min-w-12"
            disabled={busy}
            accessibilityLabel={t("finance.deleteAccount")}
            onPress={onDelete}
          >
            <AppIcon icon={AppIcons.trash} size={22} color={destructive} />
          </Button>
        </View>
      </Frame.Actions>
    </Frame.Row>
  );
}
