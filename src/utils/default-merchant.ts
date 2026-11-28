/** Restore a known selection; default only when no previous selection exists. */
export function defaultMerchant<T extends { id: string }>(
  merchants: T[],
  savedId: string | null
): T | null {
  if (savedId) return merchants.find((merchant) => merchant.id === savedId) ?? null;
  return merchants[0] ?? null;
}
