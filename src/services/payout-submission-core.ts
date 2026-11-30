import type { FinanceScope, PayoutPayload } from "@/api/endpoints/finance";
import { ApiError } from "@/api/api-error";
import { isUncertainPayout } from "@/utils/payout";
export type Submission = {
  key: string;
  account: string;
  merchant: string;
  payload: PayoutPayload;
  payoutId?: string;
  createdAt: number;
};

type Dependencies = {
  storage: {
    getString: (key: string) => string | undefined;
    set: (key: string, value: string) => unknown;
    remove: (key: string) => unknown;
  };
  sameScope: (scope: FinanceScope) => boolean;
  createKey: () => string;
  submit: (scope: FinanceScope, payload: PayoutPayload, key: string) => Promise<{ id: string }>;
  detail: (scope: FinanceScope, id: string) => Promise<unknown>;
};
export function createPayoutSubmissionService(dependencies: Dependencies) {
  const { storage } = dependencies;
  const storageKey = (s: Pick<FinanceScope, "account" | "merchant">) =>
    `payout-submission:${s.account}:${s.merchant}`;
  function readSubmission(s: FinanceScope): Submission | null {
    const raw = storage.getString(storageKey(s));
    if (!raw) return null;
    const saved = JSON.parse(raw) as Submission;
    return saved.account === s.account && saved.merchant === s.merchant ? saved : null;
  }
  function prepareSubmission(s: FinanceScope, payload: PayoutPayload): Submission {
    if (!dependencies.sameScope(s)) throw new Error("Session changed");
    const previous = readSubmission(s);
    if (previous) return previous;
    const submission: Submission = {
      key: dependencies.createKey(),
      account: s.account,
      merchant: s.merchant,
      payload: JSON.parse(JSON.stringify(payload)),
      createdAt: Date.now(),
    };
    // MMKV writes synchronously, before the first network dispatch.
    storage.set(storageKey(s), JSON.stringify(submission));
    return submission;
  }
  const flights = new Map<string, Promise<string>>();
  function submitSavedPayout(s: FinanceScope): Promise<string> {
    const id = storageKey(s);
    const flightKey = `${id}:${s.version}`;
    const flight = flights.get(flightKey);
    if (flight) return flight;
    const promise = (async () => {
      if (!dependencies.sameScope(s)) throw new Error("Session changed");
      const saved = readSubmission(s);
      if (!saved) throw new Error("No saved submission");
      try {
        const payoutId =
          saved.payoutId ?? (await dependencies.submit(s, saved.payload, saved.key)).id;
        // Keep the accepted ID durable even if the following detail refresh fails.
        storage.set(id, JSON.stringify({ ...saved, payoutId }));
        // Creation/replay snapshots never enter the detail cache.
        await dependencies.detail(s, payoutId);
        storage.remove(id);
        return payoutId;
      } catch (error) {
        if (
          error instanceof ApiError &&
          !isUncertainPayout(error.status, error.code) &&
          error.status !== 401 &&
          error.status !== 403 &&
          !readSubmission(s)?.payoutId
        )
          storage.remove(id);
        throw error;
      }
    })();
    flights.set(flightKey, promise);
    void promise
      .finally(() => {
        if (flights.get(flightKey) === promise) flights.delete(flightKey);
      })
      .catch(() => undefined);
    return promise;
  }

  return { readSubmission, prepareSubmission, submitSavedPayout };
}
