import { describe, expect, it, vi } from "vitest";

const resolveSiteLocales = vi.fn();
const publishedAt = "2026-01-03T00:00:00Z";
const updatedAt = "2026-01-04T00:00:00Z";

vi.mock("@/lib/site-url", () => ({ siteUrl: () => "https://example.test" }));
vi.mock("@/services/site", () => ({
  fetchSiteConfig: async () => ({ notFoundPageId: "error" }),
  resolveSiteLocales,
}));
vi.mock("@/services/pages", () => ({
  listPublicPages: async () => [
    { id: "article", slug: "blog/story", publishedAt, updatedAt },
    { id: "draft", slug: "/draft", publishedAt: null },
    { id: "error", slug: "/404", publishedAt },
  ],
}));

const { default: sitemap } = await import("@/app/sitemap");

describe("sitemap", () => {
  it("lists each published translation with reciprocal and self links", async () => {
    resolveSiteLocales.mockResolvedValue({ defaultLocale: "en", locales: ["en", "pl"] });
    const languages = {
      en: "https://example.test/blog/story",
      pl: "https://example.test/pl/blog/story",
    };
    const lastModified = new Date(updatedAt);
    expect(await sitemap()).toEqual([
      { url: languages.en, lastModified, alternates: { languages } },
      { url: languages.pl, lastModified, alternates: { languages } },
    ]);
  });

  it.each([
    { defaultLocale: "pl", locales: ["pl"] },
    { defaultLocale: "", locales: [] },
  ])("keeps a single unprefixed entry for $locales", async (config) => {
    resolveSiteLocales.mockResolvedValue(config);
    expect(await sitemap()).toEqual([
      { url: "https://example.test/blog/story", lastModified: new Date(updatedAt) },
    ]);
  });
});
