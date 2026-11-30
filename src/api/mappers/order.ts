import { asRecord } from "./shared";

export type StatusColor = "accent" | "success" | "warning" | "danger" | "default";

export type StatusPresentation = {
  value: string;
  label: string;
  color: StatusColor;
};

const ORDER_STATUSES: Record<string, Omit<StatusPresentation, "value">> = {
  open: { label: "Open", color: "warning" },
  completed: { label: "Completed", color: "success" },
  cancelled: { label: "Cancelled", color: "danger" },
};

const PAYMENT_STATUSES: Record<string, Omit<StatusPresentation, "value">> = {
  pending: { label: "Pending", color: "warning" },
  unpaid: { label: "Pending", color: "warning" },
  settlement: { label: "Paid", color: "success" },
  capture: { label: "Paid", color: "success" },
  paid: { label: "Paid", color: "success" },
  success: { label: "Paid", color: "success" },
  authorize: { label: "Authorized", color: "accent" },
  authorized: { label: "Authorized", color: "accent" },
  refund: { label: "Refunded", color: "warning" },
  refunded: { label: "Refunded", color: "warning" },
  partial_refund: { label: "Partially refunded", color: "warning" },
  deny: { label: "Denied", color: "danger" },
  denied: { label: "Denied", color: "danger" },
  cancel: { label: "Cancelled", color: "danger" },
  cancelled: { label: "Cancelled", color: "danger" },
  canceled: { label: "Cancelled", color: "danger" },
  expire: { label: "Expired", color: "danger" },
  expired: { label: "Expired", color: "danger" },
  failure: { label: "Failed", color: "danger" },
  failed: { label: "Failed", color: "danger" },
};

const STATUS_COLORS: Record<string, StatusColor> = {
  ...Object.fromEntries(
    Object.entries(ORDER_STATUSES).map(([value, presentation]) => [value, presentation.color])
  ),
  ...Object.fromEntries(
    Object.entries(PAYMENT_STATUSES).map(([value, presentation]) => [value, presentation.color])
  ),
  queued: "warning",
  preparing: "accent",
  ready: "success",
  delivered: "success",
  dispatched: "accent",
  picked_up: "accent",
  out_for_delivery: "accent",
  in_transit: "accent",
};

function extractStatusRecord(status: unknown): Record<string, unknown> | null {
  if (Array.isArray(status)) {
    return status.length > 0 ? extractStatusRecord(status[0]) : null;
  }
  return asRecord(status);
}

function extractDataRecord(value: unknown): Record<string, unknown> | null {
  if (Array.isArray(value)) {
    return value.length > 0 ? extractDataRecord(value[0]) : null;
  }
  return asRecord(value);
}

export function extractStatusValue(status: unknown): string {
  const rec = extractStatusRecord(status);
  if (rec) {
    if (typeof rec.value === "string") return rec.value.toLowerCase();
    if (typeof rec.code === "string") return rec.code.toLowerCase();
    if (typeof rec.status === "string") return rec.status.toLowerCase();
  }
  return typeof status === "string" ? status.toLowerCase() : "unknown";
}

export function normalizeStatusColor(status: unknown): StatusColor {
  return STATUS_COLORS[extractStatusValue(status)] ?? "default";
}

export function extractStatusLabel(status: unknown): string {
  const rec = extractStatusRecord(status);
  if (rec) {
    if (typeof rec.label === "string") return rec.label;
    if (typeof rec.name === "string") return rec.name;
    if (typeof rec.value === "string") return rec.value;
  }
  if (typeof status === "string") return status;
  return "Unknown";
}

function getStatusPresentation(
  status: unknown,
  mapping: Record<string, Omit<StatusPresentation, "value">>
): StatusPresentation {
  const value = extractStatusValue(status);
  const mapped = mapping[value];
  return mapped
    ? { value, ...mapped }
    : { value, label: extractStatusLabel(status), color: normalizeStatusColor(status) };
}

export function getOrderStatus(status: unknown): StatusPresentation {
  return getStatusPresentation(status, ORDER_STATUSES);
}

function isExpiredTimestamp(value: unknown): boolean {
  if (!value) return false;
  const timestamp =
    value instanceof Date
      ? value.getTime()
      : typeof value === "string" || typeof value === "number"
        ? new Date(value).getTime()
        : Number.NaN;
  return Number.isFinite(timestamp) && timestamp <= Date.now();
}

export function isPaymentExpired(
  status: unknown,
  expiresAt?: unknown,
  forceExpired = false
): boolean {
  const value = extractStatusValue(status);
  if (extractStatusRecord(status)?.is_successful === true) return false;
  if (value === "expire" || value === "expired") return true;
  return (
    (value === "pending" || value === "unpaid") && (forceExpired || isExpiredTimestamp(expiresAt))
  );
}

export function getPaymentStatus(
  status: unknown,
  options?: { expiresAt?: unknown; forceExpired?: boolean }
): StatusPresentation {
  const presentation = getStatusPresentation(status, PAYMENT_STATUSES);
  if (
    isPaymentExpired(status, options?.expiresAt, options?.forceExpired) &&
    ["pending", "unpaid"].includes(presentation.value)
  ) {
    return getStatusPresentation("expired", PAYMENT_STATUSES);
  }
  return presentation;
}

export function extractCustomerName(customer: unknown): string | null {
  const rec = extractDataRecord(customer);
  if (rec && typeof rec.name === "string") return rec.name;
  return null;
}

export function extractTableName(orderable: unknown): string | null {
  const rec = extractDataRecord(orderable);
  if (!rec) return null;
  if (typeof rec.table_name === "string") return rec.table_name;
  if (typeof rec.name === "string") return rec.name;
  const table = asRecord(rec.table);
  if (table && typeof table.name === "string") return table.name;
  return null;
}

export function extractTableId(orderable: unknown): string | null {
  const rec = extractDataRecord(orderable);
  if (!rec) return null;
  if (typeof rec.table_id === "string") return rec.table_id;
  if (typeof rec.id === "string") return rec.id;
  const table = extractDataRecord(rec.table);
  return table && typeof table.id === "string" ? table.id : null;
}

export function extractAreaName(orderable: unknown): string | null {
  const rec = extractDataRecord(orderable);
  if (!rec) return null;
  if (typeof rec.area_name === "string") return rec.area_name;
  const area = extractDataRecord(rec.area);
  if (area && typeof area.name === "string") return area.name;
  const table = extractDataRecord(rec.table);
  if (table && typeof table.area_name === "string") return table.area_name;
  return null;
}

export function extractPickupTime(orderable: unknown): string | null {
  const rec = extractDataRecord(orderable);
  return rec && typeof rec.pickup_time === "string" ? rec.pickup_time : null;
}

export function extractPaymentName(payment: unknown): string {
  const rec = extractDataRecord(payment);
  if (rec && typeof rec.name === "string") return rec.name;
  return "Unknown";
}

export function extractNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number") return value;
  const rec = asRecord(value);
  if (rec && typeof rec.amount === "number") return rec.amount;
  return fallback;
}

export type OrderLineItemAddOn = {
  name: string;
  options: { name: string; price: number }[];
};

export type OrderLineItem = {
  name: string;
  qty: number;
  price: number;
  originalPrice: number | null;
  discountLabel: string | null;
  discountAmount: number;
  subtotal: number;
  addOns: OrderLineItemAddOn[];
};

export function extractOrderItems(products: unknown): OrderLineItem[] {
  if (!Array.isArray(products)) return [];
  return products.map((raw) => {
    const rec = asRecord(raw) ?? {};
    const name = typeof rec.name === "string" ? rec.name : "Unknown item";
    const qty = typeof rec.qty === "number" ? rec.qty : 1;
    const basePrice =
      typeof rec.price === "number"
        ? rec.price
        : typeof rec.subtotal === "number" && qty > 0
          ? rec.subtotal / qty
          : 0;
    const discount = asRecord(rec.discount);
    const discountedPrice = typeof discount?.price === "number" ? discount.price : null;
    const price = discountedPrice ?? basePrice;
    const originalPrice =
      discountedPrice !== null && discountedPrice !== basePrice ? basePrice : null;
    const discountLabel =
      originalPrice === null
        ? null
        : discount?.unit === "percentage" && typeof discount.value === "number"
          ? `Discount (${discount.value}%)`
          : "Discount";
    const discountAmount = originalPrice === null ? 0 : (originalPrice - price) * qty;
    const subtotal = typeof rec.subtotal === "number" ? rec.subtotal : price * qty;
    const addOns = Array.isArray(rec.add_ons)
      ? rec.add_ons.map((rawAddOn) => {
          const addOn = asRecord(rawAddOn) ?? {};
          return {
            name: typeof addOn.name === "string" ? addOn.name : "Add-on",
            options: Array.isArray(addOn.options)
              ? addOn.options.map((rawOption) => {
                  const option = asRecord(rawOption) ?? {};
                  return {
                    name: typeof option.name === "string" ? option.name : "Option",
                    price: typeof option.price === "number" ? option.price : 0,
                  };
                })
              : [],
          };
        })
      : [];
    return {
      name,
      qty,
      price,
      originalPrice,
      discountLabel,
      discountAmount,
      subtotal,
      addOns,
    };
  });
}
