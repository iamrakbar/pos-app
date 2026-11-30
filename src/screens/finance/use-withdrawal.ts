import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/api/api-error";
import {
  financeApi,
  financeKey,
  sameFinanceScope,
  type FinanceScope,
  type PayoutPayload,
} from "@/api/endpoints/finance";
import { prepareSubmission, readSubmission, submitSavedPayout } from "@/services/payout-submission";
import { payoutAmount } from "@/utils/payout";
import { useFinanceError, useVisibleFinanceRefresh } from "./shared";
export function useWithdrawal(scope: FinanceScope, onAccepted: (id: string) => void) {
  const client = useQueryClient();
  const [accountId, setAccountId] = useState("");
  const [methodValue, setMethod] = useState("");
  const [amountText, setAmount] = useState("");
  const [review, setReview] = useState<string | null>(null);
  const [pending, setPending] = useState(() => readSubmission(scope));
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState<unknown>(null);
  const [coolingDown, setCoolingDown] = useState(false);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(retryTimer.current), []);
  const balance = useQuery({
    queryKey: [...financeKey(scope), "balance"],
    queryFn: ({ signal }) => financeApi.balance(scope, signal),
    retry: false,
  });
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
  const eligible =
    accounts.data?.filter(
      (a) => a.is_validated && banks.data?.some((b) => b.id === a.disbursement_id)
    ) ?? [];
  const account = eligible.find((a) => a.id === accountId);
  const methods = balance.data?.available_payout_methods ?? [];
  const method =
    methods.find((m) => m.value === methodValue) ?? (methods.length === 1 ? methods[0] : undefined);
  const amount = payoutAmount(amountText);
  const quote = useQuery({
    queryKey: [...financeKey(scope), "quote", account?.id, method?.value, amount],
    queryFn: ({ signal }) =>
      financeApi.quote(
        scope,
        { beneficiary_id: account!.id, amount: amount!, payout_method: method!.value },
        signal
      ),
    enabled: !!account && !!method && amount !== null && !pending,
    retry: false,
    staleTime: 0,
  });
  const { refetch: refetchBalance } = balance;
  const { refetch: refetchAccounts } = accounts;
  const { refetch: refetchBanks } = banks;
  const refresh = useCallback(() => {
    void refetchBalance();
    void refetchAccounts();
    void refetchBanks();
  }, [refetchBalance, refetchAccounts, refetchBanks]);
  useVisibleFinanceRefresh(refresh);
  const allError = error ?? quote.error ?? balance.error ?? accounts.error ?? banks.error;
  useFinanceError(scope, allError);
  const q = quote.data;
  const validQuote = canConfirmQuote(
    q,
    quote.isFetching || quote.isError,
    account?.id,
    method?.value,
    amount
  );
  const reviewSignature = JSON.stringify([account?.id, method?.value, amount, q]);
  const reviewed = review === reviewSignature;
  function edit(action: () => void) {
    setReview(null);
    setError(null);
    action();
  }
  async function submit(recover = false) {
    if (lock.current || (recover && coolingDown)) return;
    if (!recover && (!reviewed || !validQuote || !account || !method || amount === null)) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      if (!recover) {
        const payload: PayoutPayload = {
          beneficiary_id: account!.id,
          amount: amount!,
          payout_method: method!.value,
        };
        setPending(prepareSubmission(scope, payload));
      }
      const id = await submitSavedPayout(scope);
      if (sameFinanceScope(scope)) {
        await client.invalidateQueries({ queryKey: financeKey(scope) });
        if (sameFinanceScope(scope)) onAccepted(id);
      }
    } catch (e) {
      if (sameFinanceScope(scope)) {
        setError(e);
        setPending(readSubmission(scope));
        setReview(null);
        if (e instanceof ApiError && e.code === "IDEMPOTENCY_REQUEST_IN_PROGRESS") {
          setCoolingDown(true);
          retryTimer.current = setTimeout(() => setCoolingDown(false), e.retryAfterMs ?? 5000);
        }
        void client.invalidateQueries({ queryKey: financeKey(scope) });
      }
    }
    lock.current = false;
    setBusy(false);
  }

  return {
    accountId,
    setAccountId,
    methodValue,
    setMethod,
    amountText,
    setAmount,
    pending,
    busy,
    coolingDown,
    error,
    allError,
    balance,
    accounts,
    banks,
    eligible,
    account,
    methods,
    method,
    amount,
    quote,
    q,
    validQuote,
    reviewSignature,
    reviewed,
    setReview,
    edit,
    refresh,
    submit,
  };
}

function canConfirmQuote(
  quote: Awaited<ReturnType<typeof financeApi.quote>> | undefined,
  unavailable: boolean,
  accountId: string | undefined,
  method: PayoutPayload["payout_method"] | undefined,
  amount: number | null
) {
  if (!quote || unavailable || !accountId || !method || amount === null) return false;
  return (
    quote.payout_method.value === method &&
    quote.available_methods.some((option) => option.value === method) &&
    quote.total_debit <= quote.payable_amount
  );
}
