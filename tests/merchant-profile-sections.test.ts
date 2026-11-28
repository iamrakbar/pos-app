import { expect, test } from "bun:test";
import { merchantProfileRequest } from "../src/utils/merchant-profile";

const values = {
  name: " Old merchant name ",
  description: " Description ",
  phone: " 08123456789 ",
  email: " hello@example.test ",
  website: "",
  terms: " Terms ",
  dine_in: true,
  takeaway: true,
  delivery: false,
  cuisine_ids: ["cuisine-1", "cuisine-2"],
  restaurant_type_ids: ["type-1"],
  tax_is_enable: true,
  tax_name: " PPN ",
  tax_value: "11",
  charge_app_payment_fee_to_customer: false,
};

test("saving contact does not overwrite business details or tax from an older form snapshot", () => {
  expect(merchantProfileRequest("contact", values)).toEqual({
    phone: "08123456789",
    email: "hello@example.test",
    website: null,
  });
});

test("order settings save both order types and selected category IDs", () => {
  expect(merchantProfileRequest("orders", values)).toEqual({
    dine_in: true,
    takeaway: true,
    delivery: false,
    cuisine_ids: ["cuisine-1", "cuisine-2"],
    restaurant_type_ids: ["type-1"],
  });
});

test("turning tax off sends zero tax without changing ordering or contact", () => {
  expect(merchantProfileRequest("tax", { ...values, tax_is_enable: false })).toEqual({
    tax_is_enable: false,
    tax_name: "PPN",
    tax_value: 0,
    charge_app_payment_fee_to_customer: false,
  });
});

test("business and terms edits can clear optional text without replacing each other", () => {
  expect(merchantProfileRequest("business", { ...values, description: " " })).toEqual({
    name: "Old merchant name",
    description: null,
  });
  expect(merchantProfileRequest("terms", { ...values, terms: " " })).toEqual({ terms: null });
});

test("contact edits validate visible fields without blocking on unrelated profile values", async () => {
  const { merchantProfileSectionResolver } =
    await import("../src/schemas/merchant-profile-section");
  const t = ((key: string) => key) as import("../src/locales").Translate;
  const validate = merchantProfileSectionResolver(t, "contact");
  const result = await validate({ ...values, name: "", tax_value: "invalid" }, undefined, {
    fields: {},
    shouldUseNativeValidation: false,
  });
  expect(result.errors).toEqual({});
  const invalid = await validate({ ...values, email: "invalid" }, undefined, {
    fields: {},
    shouldUseNativeValidation: false,
  });
  expect(invalid.errors.email?.message).toBe("validation.merchantEmailInvalid");
});
