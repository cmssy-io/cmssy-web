import { describe, expect, it } from "vitest";
import { articleTitleIsPageTitle } from "./page-title";

describe("articleTitleIsPageTitle", () => {
  it("keeps the article title as the h1 of a docs page", () => {
    expect(articleTitleIsPageTitle([{ type: "docs-article" }])).toBe(true);
    expect(
      articleTitleIsPageTitle([{ type: "docs-callout" }, { type: "docs-article" }]),
    ).toBe(true);
  });

  it("gives the h1 to a hero above the article", () => {
    expect(
      articleTitleIsPageTitle([{ type: "blog-post-hero" }, { type: "docs-article" }]),
    ).toBe(false);
    expect(
      articleTitleIsPageTitle([{ type: "docs-hero" }, { type: "docs-article" }]),
    ).toBe(false);
  });

  it("ignores a hero below the article and an inactive hero", () => {
    expect(
      articleTitleIsPageTitle([{ type: "docs-article" }, { type: "hero" }]),
    ).toBe(true);
    expect(
      articleTitleIsPageTitle([
        { type: "blog-post-hero", isActive: false },
        { type: "docs-article" },
      ]),
    ).toBe(true);
  });

  it("defaults to the h1 when the blocks are unknown", () => {
    expect(articleTitleIsPageTitle(undefined)).toBe(true);
    expect(articleTitleIsPageTitle([])).toBe(true);
  });
});
