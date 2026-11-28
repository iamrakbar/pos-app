import { expect, test } from "bun:test";
import { createMerchantProfileSchema } from "../src/schemas/merchant-profile";
import type { Translate } from "../src/locales";

const schema = createMerchantProfileSchema(((key: string) => key) as Translate);
const profile = {
  name: "Test merchant",
  description: "",
  phone: "",
  email: "",
  website: "",
  terms: "",
  dine_in: true,
  takeaway: true,
  delivery: false,
  tax_is_enable: false,
  tax_name: "",
  tax_value: "",
  charge_app_payment_fee_to_customer: false,
};

test("legacy profiles can save without adding classifications", () => {
  expect(schema.safeParse(profile).success).toBe(true);
});

test("classification groups accept multiple selections independently", () => {
  expect(schema.safeParse({ ...profile, cuisine_ids: ["cuisine-1", "cuisine-2"] }).success).toBe(
    true
  );
  expect(schema.safeParse({ ...profile, restaurant_type_ids: ["type-1", "type-2"] }).success).toBe(
    true
  );
});

test("clearing a classification group reports an error on that input", () => {
  for (const field of ["cuisine_ids", "restaurant_type_ids"]) {
    const result = schema.safeParse({ ...profile, [field]: [] });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].path).toEqual([field]);
  }
});
