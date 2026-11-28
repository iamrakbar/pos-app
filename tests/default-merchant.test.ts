import { expect, test } from "bun:test";
import { defaultMerchant } from "../src/utils/default-merchant";

const memberships = [{ id: "first" }, { id: "saved" }];
test("login and launch without a saved merchant default to the first membership", () => {
  expect(defaultMerchant(memberships, null)?.id).toBe("first");
});
test("a valid saved merchant wins over membership ordering", () => {
  expect(defaultMerchant(memberships, "saved")?.id).toBe("saved");
});
test("removed merchant access requires a deliberate new selection", () => {
  expect(defaultMerchant(memberships, "removed")).toBe(null);
});
test("an account without memberships has no active merchant", () => {
  expect(defaultMerchant([], null)).toBe(null);
});
