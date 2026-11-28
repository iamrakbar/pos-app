import { expect, mock, test } from "bun:test";
import { ApiError } from "../src/api/api-error";
import type { SubscriptionPayment } from "../src/api/endpoints/subscription";
import {
  canManageSubscription,
  getSubscriptionPaymentAction,
  requiresPlanChangeConfirmation,
} from "../src/utils/subscription-billing";

type Request = {
  path: string;
  method?: string;
  body?: unknown;
  query?: Record<string, number>;
  headers?: Record<string, string>;
};

let request: (input: Request) => unknown;
const storedAttempts = new Map<string, string>();

mock.module("../src/api/client", () => ({
  apiRequest: async (path: string, options?: Omit<Request, "path">) =>
    request({ path, ...options }),
}));
mock.module("../src/lib/storage", () => ({
  storage: {
    getString: (name: string) => storedAttempts.get(name),
    set: (name: string, value: string) => storedAttempts.set(name, value),
    remove: (name: string) => storedAttempts.delete(name),
  },
}));

const {
  getSubscription,
  getSubscriptionPlans,
  getSubscriptionPayments,
  getSubscriptionPaymentStatus,
} = await import("../src/api/endpoints/subscription");
const { startSubscriptionCheckout } = await import("../src/services/subscription-checkout");

const merchantPath = "/merchant-1/subscription";
const pending: SubscriptionPayment = {
  id: "payment-uuid",
  order_id: "SUB-provider-order",
  plan_key: "monthly",
  plan_name: "Monthly",
  amount: 111_000,
  snap_token: "snap-token",
  payment_status: "pending",
  new_ends_at: "2026-12-27T10:00:00+07:00",
  created_at: "2026-11-27T10:00:00+07:00",
  paid_at: null,
};

test("first purchase uses the merchant's plans when the subscription is missing", async () => {
  const plan = {
    key: "monthly",
    name: "Monthly",
    description: "One month",
    period_label: "1 month",
    enabled: true,
    currency: "IDR",
    effective_price: 100_000,
    tax_amount: 11_000,
    gross_amount: 111_000,
  };
  request = ({ path, method, body, headers }) => {
    if (path === merchantPath) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "" });
    if (path === `${merchantPath}/plans`) return { data: [plan] };
    expect(path).toBe(`${merchantPath}/subscribe`);
    expect(method).toBe("POST");
    expect(body).toEqual({ plan_key: plan.key });
    expect(headers?.["Idempotency-Key"]).toBeTruthy();
    return { data: pending };
  };

  expect(await getSubscription("merchant-1")).toBe(null);
  expect(await getSubscriptionPlans("merchant-1")).toEqual([plan]);
  expect(await startSubscriptionCheckout("merchant-1", "owner-1", plan.key)).toBe(pending);

  request = () => {
    throw new ApiError({ status: 404, code: "OTHER_ERROR", message: "" });
  };
  await expect(getSubscription("merchant-1")).rejects.toMatchObject({ code: "OTHER_ERROR" });
});

test("renewal after expiry retries the same checkout and creates a new key for a later attempt", async () => {
  const expired = {
    plan_key: "monthly",
    status: { value: "inactive", label: "Inactive" },
    days_remaining: 0,
    can_accept_orders: false,
  };
  let calls = 0;
  let firstKey: string | undefined;
  request = ({ path, method, body, headers }) => {
    if (path === merchantPath) return { data: expired };
    expect(path).toBe(`${merchantPath}/subscribe`);
    expect(method).toBe("POST");
    expect(body).toEqual({ plan_key: "monthly" });
    const key = headers?.["Idempotency-Key"];
    expect(key).toBeTruthy();
    calls += 1;
    if (calls === 1) {
      firstKey = key;
      throw new ApiError({ status: 0, code: "NETWORK_TIMEOUT", message: "" });
    }
    if (calls === 2) expect(key).toBe(firstKey);
    if (calls === 3) expect(key).not.toBe(firstKey);
    return { data: pending };
  };

  expect((await getSubscription("merchant-1"))?.status.value).toBe("inactive");
  await expect(
    startSubscriptionCheckout("merchant-1", "manager-1", "monthly")
  ).rejects.toMatchObject({
    code: "NETWORK_TIMEOUT",
  });
  expect(await startSubscriptionCheckout("merchant-1", "manager-1", "monthly")).toBe(pending);
  await startSubscriptionCheckout("merchant-1", "manager-1", "monthly");
  expect(calls).toBe(3);
});

test("history uses API pagination and validates the latest payment by record ID before resuming", async () => {
  const meta = { current_page: 2, last_page: 3, per_page: 15, total: 40 };
  let latest = pending;
  request = ({ path, query }) => {
    if (path === `${merchantPath}/payments`) {
      expect(query).toEqual({ page: 2, per_page: 15 });
      return { data: [pending], meta };
    }
    expect(path).toBe(`${merchantPath}/payments/${pending.id}/status`);
    return { data: latest };
  };

  const history = await getSubscriptionPayments("merchant-1", 2);
  expect(history.meta).toEqual(meta);
  const createdAt = Date.parse(pending.created_at);
  const refresh = () => getSubscriptionPaymentStatus("merchant-1", history.data[0].id);
  expect(getSubscriptionPaymentAction(await refresh(), createdAt + 899_999)).toBe("open");
  expect(getSubscriptionPaymentAction(await refresh(), createdAt + 900_000)).toBe("choose-plan");

  latest = { ...pending, snap_token: null };
  expect(getSubscriptionPaymentAction(await refresh(), createdAt)).toBe("choose-plan");
  latest = { ...pending, payment_status: "expire", snap_token: null };
  expect(getSubscriptionPaymentAction(await refresh(), createdAt)).toBe("choose-plan");
  latest = { ...pending, payment_status: "settlement", snap_token: null };
  expect(getSubscriptionPaymentAction(await refresh(), createdAt)).toBe("show-status");
});

test("switching plans confirms the current pending record before replacing it", () => {
  expect(requiresPlanChangeConfirmation(pending, "yearly")).toBe(true);
  expect(requiresPlanChangeConfirmation(pending, "monthly")).toBe(false);
  expect(requiresPlanChangeConfirmation(pending, "yearly", pending.id)).toBe(false);
  expect(
    requiresPlanChangeConfirmation({ ...pending, id: "new-payment" }, "yearly", pending.id)
  ).toBe(true);
  expect(
    requiresPlanChangeConfirmation({ ...pending, payment_status: "settlement" }, "yearly")
  ).toBe(false);
});

test("checkout is restricted to owners and managers", () => {
  expect(canManageSubscription("owner")).toBe(true);
  expect(canManageSubscription("manager")).toBe(true);
  for (const role of ["cashier", "waiter", "chef", undefined]) {
    expect(canManageSubscription(role)).toBe(false);
  }
});
