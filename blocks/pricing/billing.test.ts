import { expect, it } from "vitest";
import { annualSaving } from "./billing";

it("checks annual savings against the invoice in either currency format", () => {
  expect(annualSaving("$25", "$29", "/mo ($300/year)")).toBe("$48");
  expect(annualSaving("250 $", "299 $", "/mies. (3000 $/rok)")).toBe("588 $");
  expect(annualSaving("250 $", "299 $", "/Mon. (3.000 $/Jahr)")).toBe("588 $");
  expect(annualSaving("$250", "$299", "/mo ($3,000/year)")).toBe("$588");
});

it("omits unverified savings and non-standard plans", () => {
  expect(annualSaving("$25", "$29", "($310/year)")).toBeUndefined();
  expect(annualSaving("$25", "29 €", "($300/year)")).toBeUndefined();
  expect(annualSaving("$25", "$25", "($300/year)")).toBeUndefined();
  expect(annualSaving("$0")).toBeUndefined();
});
