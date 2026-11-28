import type { MerchantProfileFormValues } from "@/schemas/merchant-profile";

export const merchantProfileFields = {
  business: ["name", "description"],
  contact: ["phone", "email", "website"],
  images: [],
  orders: ["dine_in", "takeaway", "delivery", "cuisine_ids", "restaurant_type_ids"],
  tax: ["tax_is_enable", "tax_name", "tax_value", "charge_app_payment_fee_to_customer"],
  terms: ["terms"],
} as const satisfies Record<string, readonly (keyof MerchantProfileFormValues)[]>;

export type MerchantProfileSection = keyof typeof merchantProfileFields;

export function merchantProfileRequest(
  section: MerchantProfileSection,
  values: MerchantProfileFormValues
): App.Requests.Merchant.Profile.UpdateMerchantProfileRequest {
  switch (section) {
    case "business":
      return { name: values.name.trim(), description: values.description.trim() || null };
    case "contact":
      return {
        phone: values.phone.trim() || null,
        email: values.email.trim() || null,
        website: values.website.trim() || null,
      };
    case "orders":
      return {
        dine_in: values.dine_in,
        takeaway: values.takeaway,
        delivery: values.delivery,
        cuisine_ids: values.cuisine_ids,
        restaurant_type_ids: values.restaurant_type_ids,
      };
    case "tax":
      return {
        tax_is_enable: values.tax_is_enable,
        tax_name: values.tax_name.trim(),
        tax_value: values.tax_is_enable ? Number(values.tax_value) : 0,
        charge_app_payment_fee_to_customer: values.charge_app_payment_fee_to_customer,
      };
    case "terms":
      return { terms: values.terms.trim() || null };
    case "images":
      return {};
  }
}
