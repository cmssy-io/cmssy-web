import { describe, expect, it } from "vitest";
import { coverAlt, coverUrl } from "./cover-url";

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
