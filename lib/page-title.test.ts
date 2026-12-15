import { describe, expect, it } from "vitest";
import {
  blockTitle,
  localizeContent,
  pageTitleTag,
  selectPageTitle,
  type PageBlockLike,
} from "./page-title";

const block = (
  id: string,
  type: string,
  content: Record<string, unknown>,
  extra: Partial<PageBlockLike> = {},
): PageBlockLike => ({ id, type, content, ...extra });

const pick = (blocks: PageBlockLike[], locale = "en") =>
  selectPageTitle(blocks, locale, "en", ["en", "pl"]);

describe("selectPageTitle", () => {
  it("picks the first block that renders a title", () => {
    expect(
      pick([
        block("b1", "pricing", { en: { heading: "Pay for what you use" } }),
        block("b2", "faq", { en: { heading: "Questions" } }),
      ]),
    ).toEqual({ blockId: "b1", type: "pricing", text: "Pay for what you use" });
  });

  it("uses the full split headline for Hero 2", () => {
    const content = { headlineLead: "Headless", headlineAccent: "CMS", headlineTail: "and commerce" };
    expect(pick([block("h", "hero-2", { en: content })])).toEqual({
      blockId: "h",
      type: "hero-2",
      text: "Headless CMS and commerce",
    });
  });

  it("skips a block whose heading is empty", () => {
    expect(
      pick([
        block("b1", "docs-steps", { en: { heading: "  " } }),
        block("b2", "cta", { en: { heading: "Ready" } }),
      ])?.blockId,
    ).toBe("b2");
  });

  it("reads the heading in the reader's language", () => {
    const blocks = [
      block("b1", "docs-steps", { en: { heading: "Quickstart" }, pl: { heading: "" } }),
      block("b2", "cta", { en: { heading: "Ready" }, pl: { heading: "Gotowe" } }),
    ];
    expect(pick(blocks, "en")?.blockId).toBe("b1");
    expect(pick(blocks, "pl")).toEqual({ blockId: "b2", type: "cta", text: "Gotowe" });
  });

  it("skips an inactive block", () => {
    expect(
      pick([
        block("b1", "hero", { en: { headlineLead: "Hidden" } }, { isActive: false }),
        block("b2", "faq", { en: { heading: "Questions" } }),
      ])?.blockId,
    ).toBe("b2");
  });

  it("ignores layout and untitled blocks", () => {
    expect(
      pick([
        block("h", "header", { en: { heading: "Nav" } }),
        block("s", "docs-sidebar", { en: { title: "Docs" } }),
        block("c", "docs-callout", { en: { title: "Note" } }),
        block("a", "docs-article", { en: { title: "Install" } }),
      ])?.blockId,
    ).toBe("a");
  });

  it("gives the h1 to the first of two docs-articles only", () => {
    const blocks = [
      block("c", "docs-callout", { en: { title: "Start here" } }),
      block("a1", "docs-article", { en: { title: "Installation" } }),
      block("t", "docs-tabs", { en: {} }),
      block("a2", "docs-article", { en: { title: "Connect, run and deploy" } }),
    ];
    const pageTitle = pick(blocks);
    expect(pageTitle?.blockId).toBe("a1");
    const app = { pageTitle };
    expect(pageTitleTag("docs-article", { title: "Installation" }, app, "h1")).toBe("h1");
    expect(
      pageTitleTag("docs-article", { title: "Connect, run and deploy" }, app, "h1"),
    ).toBe("h2");
  });

  it("is null when no block renders a title", () => {
    expect(pick([block("t", "docs-tabs", { en: {} })])).toBeNull();
    expect(pick([])).toBeNull();
    expect(selectPageTitle(undefined, "en", "en")).toBeNull();
  });

  it("joins a title made of several fields", () => {
    expect(
      pick([
        block("h", "hero", {
          en: { headlineLead: "Build", headlineAccent: "faster", headlineTail: "" },
        }),
      ])?.text,
    ).toBe("Build faster");
  });
});

describe("pageTitleTag", () => {
  const app = { pageTitle: { blockId: "b1", type: "pricing", text: "Plans" } };

  it("renders the page-title block as h1 and every other title as h2", () => {
    expect(pageTitleTag("pricing", { heading: "Plans" }, app, "h2")).toBe("h1");
    expect(pageTitleTag("faq", { heading: "Plans" }, app, "h2")).toBe("h2");
    expect(pageTitleTag("hero", { headlineLead: "Hi" }, app, "h1")).toBe("h2");
  });

  it("makes every title an h2 when the page has no title block", () => {
    expect(pageTitleTag("hero", { headlineLead: "Hi" }, { pageTitle: null }, "h1")).toBe("h2");
  });

  it("keeps the block's own level without the route's pick (editor)", () => {
    expect(pageTitleTag("hero", { headlineLead: "Hi" }, undefined, "h1")).toBe("h1");
    expect(pageTitleTag("faq", { heading: "Q" }, { updatedAt: "x" }, "h2")).toBe("h2");
  });
});

describe("localizeContent", () => {
  it("folds shared fields, the default language and the reader's", () => {
    expect(
      localizeContent(
        { layout: "split", en: { heading: "Docs", badge: "B" }, pl: { heading: "Dokumentacja" } },
        "pl",
        "en",
      ),
    ).toEqual({ layout: "split", heading: "Dokumentacja", badge: "B" });
    expect(localizeContent({ heading: "Flat" }, "pl", "en")).toEqual({ heading: "Flat" });
  });

  it("feeds blockTitle the same text the block renders", () => {
    expect(blockTitle("faq", { heading: "Q", headingHighlight: "A" })).toBe("Q A");
    expect(blockTitle("unknown", { heading: "Q" })).toBe("");
  });
});
