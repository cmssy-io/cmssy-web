import { describe, expect, it } from "vitest";
import nextConfig from "../next.config.mjs";

describe("image optimizer", () => {
  it("fetches remote images only from the cmssy asset host", () => {
    expect(nextConfig.images?.remotePatterns).toEqual([
      { protocol: "https", hostname: "assets.cmssy.io" },
    ]);
  });
});
