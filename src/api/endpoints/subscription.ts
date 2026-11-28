import { ApiError } from "../api-error";
import { apiRequest } from "../client";

export type MerchantSubscription = Omit<
  App.Data.Merchant.Subscription.SubscriptionData,
  "status"
> & {
  status: { value: string; label: string };
};

export type SubscriptionPayment = App.Data.Merchant.Subscription.SubscriptionPaymentData;

export type SubscriptionPlan = {
  key: string;
  name: string;
  description: string | null;
  effective_price: number;
  tax_amount: number;
  gross_amount: number;
  period_label: string | null;
  enabled: boolean;
  currency: string;
};

type Response<T> = { data: T };

const subscriptionPath = (merchantId: string) => `/${encodeURIComponent(merchantId)}/subscription`;

export async function getSubscription(merchantId: string): Promise<MerchantSubscription | null> {
  try {
    return (await apiRequest<Response<MerchantSubscription>>(subscriptionPath(merchantId))).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404 && error.code === "NOT_FOUND")
      return null;
    throw error;
  }
}

export async function getSubscriptionPlans(merchantId: string): Promise<SubscriptionPlan[]> {
  return (await apiRequest<Response<SubscriptionPlan[]>>(`${subscriptionPath(merchantId)}/plans`))
    .data;
}

export function getSubscriptionPayments(merchantId: string, page = 1) {
  return apiRequest<
    Response<SubscriptionPayment[]> & {
      meta: { current_page: number; last_page: number; per_page: number; total: number };
    }
  >(`${subscriptionPath(merchantId)}/payments`, {
    query: { page, per_page: 15 },
  });
}

export async function subscribe(merchantId: string, planKey: string, attemptKey: string) {
  return (
    await apiRequest<Response<SubscriptionPayment>>(`${subscriptionPath(merchantId)}/subscribe`, {
      method: "POST",
      body: { plan_key: planKey },
      headers: { "Idempotency-Key": attemptKey },
    })
  ).data;
}

export async function getSubscriptionPaymentStatus(merchantId: string, paymentId: string) {
  return (
    await apiRequest<Response<SubscriptionPayment>>(
      `${subscriptionPath(merchantId)}/payments/${encodeURIComponent(paymentId)}/status`
    )
  ).data;
}
