import { describe, expect, it, vi } from "vitest";
import { canPreview, demoStores } from "./preview";

const origin = "https://cmssy-next-storefront.vercel.app";
describe("guest preview destinations", () => {
  it("only sends content to the deployed storefronts", () => {
    for (const url of [undefined, "/path", origin + ".invalid", origin + ":8080", origin + "@example.org",
      origin.replace("https", "http"), origin.replace("//", "//user@"), "https://other.vercel.app"]) {
      expect(canPreview(url)).toBe(false);
    }
  });

  it("supports browsers without URL.canParse", () => {
    const original = URL;
    vi.stubGlobal("URL", class extends original {});
    Object.defineProperty(URL, "canParse", { value: undefined });
    try {
      expect(canPreview(origin)).toBe(true);
      expect(canPreview("invalid")).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("preserves locale and query, opts in by fragment, and renders one frame per store", () => {
    const next = { title: "Next.js", url: origin + "/pl/product?a=1#old" };
    const astro = { title: "Astro", url: "https://cmssy-astro-demo.vercel.app" };
    const remix = { title: "Remix", url: "https://cmssy-remix-demo.vercel.app" };
    expect(demoStores([next, next, astro, remix, {}, { title: "Other", url: "https://example.org" }])).toEqual([
      { title: next.title, url: origin + "/pl/product?a=1#cmssy-demo" },
      { title: astro.title, url: astro.url + "/#cmssy-demo" },
      { title: remix.title, url: remix.url + "/#cmssy-demo" },
    ]);
  });
});
