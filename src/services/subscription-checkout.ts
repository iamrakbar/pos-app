import { subscribe } from "@/api/endpoints/subscription";
import { storage } from "@/lib/storage";
import { createOperationId } from "@/utils/operation-id";

function attemptStorageKey(merchantId: string, userId: string, planKey: string) {
  return `subscription-attempt:${merchantId}:${userId}:${planKey}`;
}

export async function startSubscriptionCheckout(
  merchantId: string,
  userId: string,
  planKey: string
) {
  const storageKey = attemptStorageKey(merchantId, userId, planKey);
  const attemptKey = storage.getString(storageKey) ?? createOperationId();
  storage.set(storageKey, attemptKey);

  const payment = await subscribe(merchantId, planKey, attemptKey);
  storage.remove(storageKey);
  return payment;
}
