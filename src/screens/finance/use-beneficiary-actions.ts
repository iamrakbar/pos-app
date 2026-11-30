import { useCallback, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  financeApi,
  financeKey,
  sameFinanceScope,
  type Beneficiary,
  type Fees,
  type FinanceScope,
} from "@/api/endpoints/finance";
import { ApiError } from "@/api/api-error";
import { storage } from "@/lib/storage";
import { useFinanceError, useVisibleFinanceRefresh } from "./shared";
export function useBeneficiaryActions(scope: FinanceScope) {
  const client = useQueryClient();
  const [bank, setBank] = useState("");
  const [number, setNumber] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [verificationUnknown, setVerificationUnknown] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [verification, setVerification] = useState<{ account: Beneficiary; fees: Fees } | null>(
    null
  );
  const [savedAccount, setSavedAccount] = useState<Beneficiary | null>(null);
  const attemptKey = `beneficiary-create:${scope.account}:${scope.merchant}`;
  const [uncertain, setUncertain] = useState(() => !!storage.getString(attemptKey));
  const accounts = useQuery({
    queryKey: [...financeKey(scope), "accounts"],
    queryFn: ({ signal }) => financeApi.accounts(scope, signal),
    retry: false,
  });
  const banks = useQuery({
    queryKey: [...financeKey(scope), "banks"],
    queryFn: ({ signal }) => financeApi.banks(scope, signal),
    retry: false,
  });
  const { refetch: refetchAccounts } = accounts;
  const { refetch: refetchBanks } = banks;
  const refresh = useCallback(() => {
    void refetchAccounts();
    void refetchBanks();
  }, [refetchAccounts, refetchBanks]);
  useVisibleFinanceRefresh(refresh);
  useFinanceError(scope, error ?? accounts.error ?? banks.error);
  const invalidate = () => client.invalidateQueries({ queryKey: financeKey(scope) });
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      if (sameFinanceScope(scope)) {
        setError(e);
        refresh();
        void invalidate();
      }
    }
    lock.current = false;
    setBusy(false);
  }
  async function quoteVerification(account: Beneficiary) {
    setVerification(null);
    const fees = await financeApi.verificationQuote(scope);
    if (sameFinanceScope(scope)) setVerification({ account, fees });
  }
  async function create() {
    if (savedAccount) {
      await quoteVerification(savedAccount);
      return;
    }
    if (uncertain) {
      const candidate = JSON.parse(storage.getString(attemptKey)!) as {
        disbursement_id: string;
        account_number: string;
      };
      const saved = await financeApi.accounts(scope);
      const match = saved.find(
        (a) =>
          a.account_number === candidate.account_number &&
          a.disbursement_id === candidate.disbursement_id
      );
      client.setQueryData([...financeKey(scope), "accounts"], saved);
      storage.remove(attemptKey);
      setUncertain(false);
      setBank(candidate.disbursement_id);
      setNumber(candidate.account_number);
      if (match) {
        setSavedAccount(match);
        if (!match.is_validated) await quoteVerification(match);
      }
      return;
    }
    const payload = { disbursement_id: bank, account_number: number, is_default: false };
    storage.set(attemptKey, JSON.stringify(payload));
    let account: Beneficiary;
    try {
      account = await financeApi.createAccount(scope, payload);
    } catch (e) {
      if (!(e instanceof ApiError) || e.status === 0 || e.status >= 500) setUncertain(true);
      else storage.remove(attemptKey);
      throw e;
    }
    storage.remove(attemptKey);
    setSavedAccount(account);
    await invalidate();
    await quoteVerification(account);
  }
  async function verify() {
    if (!verification?.account.disbursement_id) return;
    const { account, fees } = verification;
    // Consume confirmation before dispatch; another attempt must get a fresh quote.
    setVerification(null);
    setVerificationUnknown(false);
    try {
      await financeApi.verify(scope, {
        disbursement_id: account.disbursement_id!,
        account_number: account.account_number,
        confirmed_total_debit: fees.total_debit,
      });
    } catch (e) {
      if (!(e instanceof ApiError) || e.status === 0 || e.status >= 500)
        setVerificationUnknown(true);
      throw e;
    }
    await invalidate();
  }

  return {
    bank,
    setBank,
    number,
    setNumber,
    error,
    verificationUnknown,
    busy,
    verification,
    setVerification,
    savedAccount,
    uncertain,
    accounts,
    banks,
    quoteVerification,
    refresh,
    run,
    create,
    verify,
    invalidate,
  };
}
