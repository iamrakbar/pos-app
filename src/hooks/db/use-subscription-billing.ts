import {
  getSubscription,
  getSubscriptionPayments,
  getSubscriptionPlans,
} from "@/api/endpoints/subscription";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

export const subscriptionKey = (merchantId: string) =>
  ["merchants", merchantId, "subscription"] as const;
export const subscriptionHistoryKey = (merchantId: string) =>
  [...subscriptionKey(merchantId), "payments"] as const;

export function useSubscriptionBilling(merchantId: string) {
  const summary = useQuery({
    queryKey: subscriptionKey(merchantId),
    queryFn: () => getSubscription(merchantId),
  });
  const plans = useQuery({
    queryKey: [...subscriptionKey(merchantId), "plans"],
    queryFn: () => getSubscriptionPlans(merchantId),
  });
  return { summary, plans };
}

export function useSubscriptionHistory(merchantId: string, page: number, open: boolean) {
  return useQuery({
    queryKey: [...subscriptionHistoryKey(merchantId), page],
    queryFn: () => getSubscriptionPayments(merchantId, page),
    enabled: open,
    placeholderData: keepPreviousData,
  });
}
