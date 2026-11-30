export const isTerminalPayout = (status: string) =>
  ["disbursed", "rejected", "cancelled"].includes(status);
export const maskAccount = (number: string | null) => (number ? `•••• ${number.slice(-4)}` : "—");
export function payoutAmount(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount >= 10_000 ? amount : null;
}
export function isUncertainPayout(status: number, code?: string) {
  return (
    status === 0 ||
    status >= 500 ||
    code === "IDEMPOTENCY_REQUEST_IN_PROGRESS" ||
    code === "IDEMPOTENCY_KEY_REUSED"
  );
}

export function nextPayoutPage(meta: {
  current_page: number;
  last_page: number;
}): number | undefined {
  return meta.current_page < meta.last_page ? meta.current_page + 1 : undefined;
}
export function uniquePayouts<T extends { id: string }>(payouts: T[]): T[] {
  const seen = new Set<string>();
  return payouts.filter((payout) => {
    if (seen.has(payout.id)) return false;
    seen.add(payout.id);
    return true;
  });
}

/** Future statuses stay neutral and unresolved; only disbursed is a paid outcome. */
export function payoutStatusVariant(status: string): "success" | "warning" | "secondary" {
  if (status === "disbursed") return "success";
  return [
    "new",
    "processed",
    "waiting_disbursement",
    "awaiting_manual_transfer",
    "processing",
    "under_review",
  ].includes(status)
    ? "warning"
    : "secondary";
}
