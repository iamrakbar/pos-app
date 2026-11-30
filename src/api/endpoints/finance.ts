import { apiRequest } from "../client";
import { ApiError } from "../api-error";
import type { RequestOptions } from "../session-client";
import { useAuth } from "@/stores/use-auth";

export type Beneficiary = App.Data.Merchant.Finance.BeneficiaryData;
export type Payout = App.Data.Merchant.Finance.PayoutData;
export type PayoutPayload = App.Requests.Merchant.Finance.StorePayoutRequest & {
  payout_method: App.Requests.Merchant.MerchantPayoutMethodEnum;
};
export type Method = { value: PayoutPayload["payout_method"]; label: string };
export type Bank = { id: string; name: string; code: string };
export type Balance = {
  payable_amount: number;
  pending_amount: number;
  available_payout_methods: Method[];
};
export type Fees = { fee: number; app_fee: number; total_debit: number };
export type Quote = Fees & {
  available_methods: Method[];
  payout_method: Method;
  payable_amount: number;
};
export type History = {
  data: Payout[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
};
export type FinanceScope = { account: string; merchant: string; version: number };
export const canAccessFinance = (role?: string) => role === "owner" || role === "manager";
export const financeKey = (s: FinanceScope) =>
  ["finance", s.account, s.merchant, s.version] as const;
export function currentFinanceScope(): FinanceScope | null {
  const s = useAuth.getState();
  return s.token && s.validated && s.user && s.merchantId && canAccessFinance(s.user.role)
    ? { account: s.user.id, merchant: s.merchantId, version: s.sessionVersion }
    : null;
}
export function sameFinanceScope(scope: FinanceScope) {
  const current = currentFinanceScope();
  return (
    !!current &&
    current.account === scope.account &&
    current.merchant === scope.merchant &&
    current.version === scope.version
  );
}

/** Abort finance transport as soon as membership, merchant or session changes. */
async function request<T>(scope: FinanceScope, path: string, options: RequestOptions = {}) {
  const controller = new AbortController();
  const check = () => {
    if (!sameFinanceScope(scope)) controller.abort();
  };
  const unsubscribe = useAuth.subscribe(check);
  const abort = () => controller.abort();
  options.signal?.addEventListener("abort", abort, { once: true });
  check();
  if (options.signal?.aborted) controller.abort();
  try {
    if (controller.signal.aborted)
      throw new ApiError({ status: 0, code: "SESSION_CHANGED", message: "Session changed" });
    const result = await apiRequest<T>(`/${scope.merchant}${path}`, {
      ...options,
      signal: controller.signal,
    });
    if (!sameFinanceScope(scope))
      throw new ApiError({ status: 0, code: "SESSION_CHANGED", message: "Session changed" });
    return result;
  } finally {
    unsubscribe();
    options.signal?.removeEventListener("abort", abort);
  }
}
const data = async <T>(promise: Promise<{ data: T }>) => (await promise).data;
export const financeApi = {
  balance: (s: FinanceScope, signal?: AbortSignal) =>
    data(request<{ data: Balance }>(s, "/payouts/balance", { signal })),
  banks: (s: FinanceScope, signal?: AbortSignal) =>
    data(request<{ data: Bank[] }>(s, "/beneficiaries/banks", { signal })),
  accounts: (s: FinanceScope, signal?: AbortSignal) =>
    data(request<{ data: Beneficiary[] }>(s, "/beneficiaries", { signal })),
  createAccount: (s: FinanceScope, body: App.Requests.Merchant.Finance.StoreBeneficiaryRequest) =>
    data(request<{ data: Beneficiary }>(s, "/beneficiaries", { method: "POST", body })),
  deleteAccount: (s: FinanceScope, id: string) =>
    request(s, `/beneficiaries/${encodeURIComponent(id)}`, { method: "DELETE" }),
  verificationQuote: (s: FinanceScope) =>
    data(request<{ data: Fees }>(s, "/beneficiaries/verification-quote")),
  verify: (s: FinanceScope, body: App.Requests.Merchant.Finance.ValidateBeneficiaryRequest) =>
    data(
      request<{ data: Pick<Beneficiary, "account_holder" | "account_number" | "disbursement_id"> }>(
        s,
        "/beneficiaries/validate",
        { method: "POST", body }
      )
    ),
  quote: (
    s: FinanceScope,
    body: Pick<PayoutPayload, "beneficiary_id" | "amount" | "payout_method">,
    signal?: AbortSignal
  ) => data(request<{ data: Quote }>(s, "/payouts/quote", { query: body, signal })),
  submit: (s: FinanceScope, body: PayoutPayload, key: string) =>
    data(
      request<{ data: Payout }>(s, "/payouts", {
        method: "POST",
        body,
        headers: { "Idempotency-Key": key },
      })
    ),
  history: (s: FinanceScope, page: number, signal?: AbortSignal) =>
    request<History>(s, "/payouts", { query: { page, per_page: 15 }, signal }),
  detail: (s: FinanceScope, id: string, signal?: AbortSignal) =>
    data(request<{ data: Payout }>(s, `/payouts/${encodeURIComponent(id)}`, { signal })),
};
