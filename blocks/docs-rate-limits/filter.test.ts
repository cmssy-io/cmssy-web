import { describe, expect, it } from "vitest";
import { limitGroups, unitFor } from "@/lib/limits";
import { filterLimits } from "./filter";

const groups = limitGroups({
  delivery: null,
  groups: ["delivery", "media"],
  protection: ["delivery", "media"].map(group => ({
    name: group + "PerUser", group, resource: group + "-requests",
    scope: "identity", window: "minute", unit: "requests", value: 12, configurable: true,
  })),
}, []);
const terms = [{ key: "identity", label: "konto" }];

describe("limit search", () => {
  it("combines localized terms with resource keys", () => {
    expect(filterLimits(groups, terms, " KONTO delivery ", "identity")).toEqual([groups[0]]);
  });
  it("respects scope and removes empty groups", () => {
    expect(filterLimits(groups, terms, "mediaPerUser", "ip")).toEqual([]);
    expect(filterLimits(groups, terms, "mediaPerUser", "")).toEqual([groups[1]]);
    expect(filterLimits(groups, terms, "", "")).toEqual(groups);
  });
});

it("uses optional CMS plural variants with a fallback to the original label", () => {
  const vocab = [{ key: "attempts", label: "prób" }, { key: "attempts.few", label: "próby" }];
  const rules = new Intl.PluralRules("pl");
  expect(unitFor(vocab, "attempts", 3, rules)).toBe("próby");
  expect(unitFor(vocab, "attempts", 13, rules)).toBe("prób");
});
