import { describe, expect, it } from "vitest";
import loader from "./image-loader";
import nextConfig from "../next.config.mjs";

describe("image optimizer", () => {
  it("routes cmssy assets through the SDK loader", () => {
    expect(nextConfig.images?.loader).toBe("custom");
    expect(nextConfig.images?.loaderFile).toBe("./lib/image-loader.ts");
    expect(loader({ src: "https://assets.cmssy.io/site/photo.png", width: 800 }))
      .toMatch(/^https:\/\/assets\.cmssy\.io\/cdn-cgi\/image\/.*width=800,/);
  });

  it("keeps the cmssy remote pattern", () => {
    expect(nextConfig.images?.remotePatterns).toEqual([
      { protocol: "https", hostname: "assets.cmssy.io" },
    ]);
  });
});
