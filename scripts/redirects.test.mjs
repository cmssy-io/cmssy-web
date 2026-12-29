import { describe, expect, it } from "vitest";
import config from "../next.config.mjs";

describe("retired paths in Search Console", () => {
  it.each([
    ["/docs/mcp-server", "/docs/api/mcp"],
    ["/docs/blocks/advanced", "/docs/blocks"],
    ["/docs/templates", "/docs/editor/pages#page-types"],
    ["/blog/best-cms-for-startups", "/blog/what-is-headless-cms#choosing-a-cms-for-a-startup"],
  ])("moves %s directly to the matching guide in both languages", async (path, target) => {
    const rules = await config.redirects?.() ?? [];
    for (const prefix of ["", "/pl"]) {
      const expected = prefix ? target.replace("#choosing-a-cms-for-a-startup", "#cms-dla-startupu") : target;
      const matches = rules.filter(rule => rule.source === prefix + path);
      expect(matches).toEqual([{ source: prefix + path, destination: prefix + expected, permanent: true }]);
      expect(rules.some(rule => rule.source === matches[0].destination.split("#")[0])).toBe(false);
    }
  });
});
