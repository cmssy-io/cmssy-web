import { describe, expect, it } from "vitest";
import { coverAlt, coverUrl, heroCoverAlt, ogImageAlt } from "./cover-url";

const field = (value: unknown) => [
  { fieldKey: "author", value: "Cmssy Team" },
  { fieldKey: "cover_image", value },
];

describe("coverUrl", () => {
  it("reads a media reference", () => {
    const url = "https://assets.cmssy.io/a.webp";
    expect(coverUrl(field({ id: "m1", url }))).toBe(url);
  });

  it("reads a legacy url string", () => {
    expect(coverUrl(field("https://assets.cmssy.io/old.jpg"))).toBe(
      "https://assets.cmssy.io/old.jpg",
    );
  });

  it("treats a missing, empty or malformed cover as none", () => {
    expect(coverUrl(undefined)).toBeUndefined();
    expect(coverUrl([])).toBeUndefined();
    expect(coverUrl(field(""))).toBeUndefined();
    expect(coverUrl(field({ url: "" }))).toBeUndefined();
    expect(coverUrl(field({ url: 7 }))).toBeUndefined();
    expect(coverUrl(field(null))).toBeUndefined();
  });
});

describe("coverAlt", () => {
  it("reads the alt of a media reference", () => {
    expect(
      coverAlt(field({ url: "https://assets.cmssy.io/a.webp", alt: " A diagram " })),
    ).toBe("A diagram");
  });

  it("has none for a url string, a missing or a blank alt", () => {
    expect(coverAlt(field("https://assets.cmssy.io/old.jpg"))).toBeUndefined();
    expect(coverAlt(field({ url: "https://assets.cmssy.io/a.webp" }))).toBeUndefined();
    expect(coverAlt(field({ url: "x", alt: "  " }))).toBeUndefined();
    expect(coverAlt(field({ url: "x", alt: 3 }))).toBeUndefined();
    expect(coverAlt(undefined)).toBeUndefined();
  });
});

describe("heroCoverAlt", () => {
  const url = "https://assets.cmssy.io/cover.webp";
  const hero = (content: Record<string, unknown>) => [
    { type: "docs-article", content: { en: { title: "Body" } } },
    { type: "blog-post-hero", content },
  ];
  const localized = hero({
    en: { title: "T", coverImage: { url, alt: "Bar chart: monthly cost" } },
    pl: { title: "T", coverImage: { url, alt: "Wykres słupkowy: miesięczny koszt" } },
  });

  it("reads the hero's alt in the reader's language", () => {
    expect(heroCoverAlt(localized, "pl", "en", url)).toBe(
      "Wykres słupkowy: miesięczny koszt",
    );
    expect(heroCoverAlt(localized, "en", "en", url)).toBe("Bar chart: monthly cost");
  });

  it("falls back to the default language's alt", () => {
    expect(heroCoverAlt(localized, "de", "en", url)).toBe("Bar chart: monthly cost");
  });

  it("has none for another image, no hero, or no alt", () => {
    expect(heroCoverAlt(localized, "pl", "en", "https://assets.cmssy.io/other.webp")).toBeUndefined();
    expect(heroCoverAlt([], "pl", "en", url)).toBeUndefined();
    expect(heroCoverAlt(undefined, "pl", "en", url)).toBeUndefined();
    expect(heroCoverAlt(hero({ en: { coverImage: { url, alt: " " } } }), "en", "en", url)).toBeUndefined();
  });

  it("reads a coverImage stored outside the language keys", () => {
    expect(heroCoverAlt(hero({ coverImage: { url, alt: "Shared" } }), "pl", "en", url)).toBe("Shared");
  });
});

describe("ogImageAlt", () => {
  it("prefers the hero alt, then the cover field alt, then the title", () => {
    const cover = "https://assets.cmssy.io/cover.webp";
    expect(ogImageAlt({ cover, heroAlt: "pl", coverFieldAlt: "en", title: "T" })).toBe("pl");
    expect(ogImageAlt({ cover, heroAlt: undefined, coverFieldAlt: "en", title: "T" })).toBe("en");
    expect(ogImageAlt({ cover, heroAlt: undefined, coverFieldAlt: undefined, title: "T" })).toBe("T");
  });

  it("uses the title for the site default image", () => {
    expect(ogImageAlt({ cover: undefined, heroAlt: "pl", coverFieldAlt: "en", title: "T" })).toBe("T");
  });
});
