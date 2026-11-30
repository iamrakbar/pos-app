import { expect, test } from "bun:test";
import { isPaymentExpired } from "../src/api/mappers/order";

test("a successful payment wins over an elapsed deadline and a completed countdown", () => {
  const past = "2020-01-01T00:00:00Z";
  for (const status of [
    "paid",
    "settlement",
    "capture",
    "success",
    { value: "pending", is_successful: true },
  ]) {
    expect(isPaymentExpired(status, past, true)).toBe(false);
  }
  expect(isPaymentExpired({ value: "pending", is_successful: false }, past)).toBe(true);
  expect(isPaymentExpired({ value: "unpaid", is_successful: false }, undefined, true)).toBe(true);
  expect(isPaymentExpired("expired")).toBe(true);
  expect(isPaymentExpired("pending", "2999-01-01T00:00:00Z")).toBe(false);
});
