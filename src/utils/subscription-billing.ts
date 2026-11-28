import type { SubscriptionPayment } from "@/api/endpoints/subscription";

const SNAP_RESUME_WINDOW_MS = 15 * 60 * 1000;

export function canManageSubscription(role: string | undefined): boolean {
  return role === "owner" || role === "manager";
}

export function getSubscriptionPaymentAction(
  payment: Pick<SubscriptionPayment, "payment_status" | "snap_token" | "created_at">,
  now = Date.now()
): "open" | "choose-plan" | "show-status" {
  if (payment.payment_status === "expire") return "choose-plan";
  if (payment.payment_status !== "pending") return "show-status";
  const expiresAt = Date.parse(payment.created_at) + SNAP_RESUME_WINDOW_MS;
  return payment.snap_token && now < expiresAt ? "open" : "choose-plan";
}

export function requiresPlanChangeConfirmation(
  payment: Pick<SubscriptionPayment, "id" | "payment_status" | "plan_key"> | undefined,
  planKey: string,
  confirmedPaymentId?: string
): boolean {
  return (
    payment?.payment_status === "pending" &&
    payment.plan_key !== planKey &&
    payment.id !== confirmedPaymentId
  );
}
