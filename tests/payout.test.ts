import { expect, test } from "bun:test";
import { ApiError } from "../src/api/api-error";
import { createPayoutSubmissionService } from "../src/services/payout-submission-core";
import { isTerminalPayout, maskAccount, payoutAmount } from "../src/utils/payout";
import type { FinanceScope, PayoutPayload } from "../src/api/endpoints/finance";

const scope: FinanceScope = { account: "owner-1", merchant: "merchant-1", version: 1 };
const payload: PayoutPayload = {
  beneficiary_id: "bank-account",
  amount: 100_000,
  payout_method: "manual_transfer",
  notes: "Weekly",
};
function harness() {
  const records = new Map<string, string>();
  let active = scope;
  let sequence = 0;
  const calls: { payload: PayoutPayload; key: string }[] = [];
  let post: () => Promise<{ id: string }> = async () => ({ id: "payout-1" });
  let detail: (id: string) => Promise<unknown> = async () => ({ status: { value: "disbursed" } });
  const dependencies = {
    storage: {
      getString: (key: string) => records.get(key),
      set: (key: string, value: string) => records.set(key, value),
      remove: (key: string) => records.delete(key),
    },
    sameScope: (s: FinanceScope) => JSON.stringify(s) === JSON.stringify(active),
    createKey: () => `submission-${++sequence}`,
    submit: async (_s: FinanceScope, body: PayoutPayload, key: string) => {
      expect(records.size).toBe(1);
      calls.push({ payload: body, key });
      return post();
    },
    detail: async (_s: FinanceScope, id: string) => detail(id),
  };
  return {
    records,
    calls,
    service: createPayoutSubmissionService(dependencies),
    restart: () => createPayoutSubmissionService(dependencies),
    post: (fn: typeof post) => {
      post = fn;
    },
    detail: (fn: typeof detail) => {
      detail = fn;
    },
    switch: (s: FinanceScope) => {
      active = s;
    },
  };
}

test("IDR principal is an integer with minimum and safe bounds; account masking preserves suffix", () => {
  expect(payoutAmount("10000")).toBe(10000);
  for (const invalid of ["9999", "10.000", "10000.5", "1e5", "-10000", "9007199254740992", ""])
    expect(payoutAmount(invalid)).toBe(null);
  expect(maskAccount("0000123456")).toBe("•••• 3456");
  for (const unresolved of [
    "new",
    "processed",
    "processing",
    "awaiting_manual_transfer",
    "waiting_disbursement",
    "under_review",
    "future_status",
  ])
    expect(isTerminalPayout(unresolved)).toBe(false);
  for (const terminal of ["disbursed", "cancelled", "rejected"])
    expect(isTerminalPayout(terminal)).toBe(true);
});

test("persist before send; timeout and process restart replay one immutable payload and key", async () => {
  const h = harness();
  const original = { ...payload };
  const prepared = h.service.prepareSubmission(scope, original);
  original.amount = 200_000;
  h.post(async () => {
    throw new ApiError({ status: 0, code: "NETWORK_TIMEOUT", message: "timeout" });
  });
  await expect(h.service.submitSavedPayout(scope)).rejects.toMatchObject({
    code: "NETWORK_TIMEOUT",
  });
  const restarted = h.restart();
  expect(restarted.prepareSubmission(scope, { ...payload, amount: 300_000 }).key).toBe(
    prepared.key
  );
  h.post(async () => ({ id: "payout-1" }));
  let detailId = "";
  h.detail(async (id) => {
    detailId = id;
    return { status: { value: "disbursed" } };
  });
  expect(await restarted.submitSavedPayout(scope)).toBe("payout-1");
  expect(h.calls.map((call) => call.key)).toEqual([prepared.key, prepared.key]);
  expect(h.calls.map((call) => call.payload)).toEqual([payload, payload]);
  expect(detailId).toBe("payout-1");
  expect(restarted.readSubmission(scope)).toBe(null);
});

test("double tap shares one request and accepted ID survives a failed current-detail fetch", async () => {
  const h = harness();
  h.service.prepareSubmission(scope, payload);
  let complete: (value: { id: string }) => void = () => {};
  h.post(
    () =>
      new Promise((resolve) => {
        complete = resolve;
      })
  );
  h.detail(async () => {
    throw new ApiError({ status: 503, message: "unavailable" });
  });
  const first = h.service.submitSavedPayout(scope);
  expect(h.service.submitSavedPayout(scope)).toBe(first);
  complete({ id: "payout-1" });
  await expect(first).rejects.toMatchObject({ status: 503 });
  expect(h.service.readSubmission(scope)?.payoutId).toBe("payout-1");
  h.detail(async () => ({ status: { value: "disbursed" } }));
  expect(await h.restart().submitSavedPayout(scope)).toBe("payout-1");
  expect(h.calls.length).toBe(1);
});

test("auth expiry and ambiguous conflicts preserve keys; definite rejection allows new confirmation", async () => {
  for (const [status, code] of [
    [401, "UNAUTHORIZED"],
    [403, "FORBIDDEN"],
    [409, "IDEMPOTENCY_KEY_REUSED"],
    [409, "IDEMPOTENCY_REQUEST_IN_PROGRESS"],
    [503, "SERVICE_UNAVAILABLE"],
  ] as const) {
    const h = harness();
    const saved = h.service.prepareSubmission(scope, payload);
    h.post(async () => {
      throw new ApiError({ status, code, message: "failed" });
    });
    await expect(h.service.submitSavedPayout(scope)).rejects.toMatchObject({ status });
    expect(h.service.readSubmission(scope)?.key).toBe(saved.key);
  }
  const h = harness();
  const old = h.service.prepareSubmission(scope, payload);
  h.post(async () => {
    throw new ApiError({ status: 422, code: "INSUFFICIENT_BALANCE", message: "failed" });
  });
  await expect(h.service.submitSavedPayout(scope)).rejects.toMatchObject({ status: 422 });
  expect(h.service.readSubmission(scope)).toBe(null);
  expect(h.service.prepareSubmission(scope, { ...payload, amount: 10_000 }).key).not.toBe(old.key);
});

test("merchant/account switch prevents dispatch and does not lose the original recoverable intent", async () => {
  const h = harness();
  h.service.prepareSubmission(scope, payload);
  const other = { ...scope, merchant: "merchant-2" };
  h.switch(other);
  await expect(h.service.submitSavedPayout(scope)).rejects.toMatchObject({
    message: "Session changed",
  });
  expect(h.calls.length).toBe(0);
  expect(h.service.readSubmission(other)).toBe(null);
  expect(h.service.readSubmission({ ...scope, account: "owner-2" })).toBe(null);
  h.switch({ ...scope, version: 2 });
  expect(await h.restart().submitSavedPayout({ ...scope, version: 2 })).toBe("payout-1");
});

test("infinite payout history advances from API metadata and stops at the last page", async () => {
  const { nextPayoutPage, uniquePayouts } = await import("../src/utils/payout");
  expect(nextPayoutPage({ current_page: 1, last_page: 3 })).toBe(2);
  expect(nextPayoutPage({ current_page: 2, last_page: 3 })).toBe(3);
  expect(nextPayoutPage({ current_page: 3, last_page: 3 })).toBe(undefined);
  expect(nextPayoutPage({ current_page: 1, last_page: 0 })).toBe(undefined);
  // New requests can shift records across page boundaries during a refresh.
  expect(
    uniquePayouts([
      { id: "new", status: "paid" },
      { id: "old", status: "paid" },
      { id: "old", status: "pending" },
      { id: "older", status: "rejected" },
    ])
  ).toEqual([
    { id: "new", status: "paid" },
    { id: "old", status: "paid" },
    { id: "older", status: "rejected" },
  ]);
});

test("future payout statuses remain neutral rather than implying approval or payment", async () => {
  const { payoutStatusVariant } = await import("../src/utils/payout");
  expect(payoutStatusVariant("disbursed")).toBe("success");
  expect(payoutStatusVariant("awaiting_manual_transfer")).toBe("warning");
  expect(payoutStatusVariant("under_review")).toBe("warning");
  expect(payoutStatusVariant("rejected")).toBe("secondary");
  expect(payoutStatusVariant("future_status")).toBe("secondary");
  expect(isTerminalPayout("future_status")).toBe(false);
});
