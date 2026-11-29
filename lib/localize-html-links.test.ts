import { describe, expect, it } from "vitest";
import { localizeContentHref, localizeHtmlLinks } from "./localize-html-links";

const pl = { current: "pl", default: "en", enabled: ["en", "pl", "de", "fr", "es"] };
const en = { ...pl, current: "en" };

describe("localizeContentHref", () => {
  it("prefixes a root-relative page link for a non-default locale", () => {
    expect(localizeContentHref("/blog/cmssy-vs-contentful", pl)).toBe(
      "/pl/blog/cmssy-vs-contentful",
    );
    expect(localizeContentHref("/pricing", pl)).toBe("/pl/pricing");
    expect(localizeContentHref("/", pl)).toBe("/pl");
  });

  it("keeps the query string and the fragment", () => {
    expect(localizeContentHref("/pricing?plan=pro#faq", pl)).toBe(
      "/pl/pricing?plan=pro#faq",
    );
  });

  it("leaves every link alone in the default locale", () => {
    expect(localizeContentHref("/pricing", en)).toBe("/pricing");
    expect(localizeContentHref("/pricing", null)).toBe("/pricing");
  });

  it("leaves a link already led by a locale", () => {
    expect(localizeContentHref("/pl/pricing", pl)).toBe("/pl/pricing");
    expect(localizeContentHref("/de/pricing", pl)).toBe("/de/pricing");
    expect(localizeContentHref("/en/pricing", pl)).toBe("/en/pricing");
  });

  it("leaves external, protocol-relative, anchor, mail and relative links", () => {
    for (const href of [
      "https://www.contentful.com/pricing",
      "//cdn.example.com/x",
      "#section",
      "mailto:contact@cmssy.com",
      "tel:+48123",
      "docs/quickstart",
      "",
    ]) {
      expect(localizeContentHref(href, pl)).toBe(href);
    }
  });

  it("leaves API, editor, markdown and asset paths", () => {
    for (const href of [
      "/api/revalidate",
      "/api",
      "/cmssy-edit/pricing",
      "/docs-md/quickstart",
      "/_next/static/x.js",
      "/docs/quickstart.md",
      "/llms.txt",
      "/images/cover.webp",
    ]) {
      expect(localizeContentHref(href, pl)).toBe(href);
    }
  });
});

describe("localizeHtmlLinks", () => {
  it("rewrites internal anchors and nothing else", () => {
    const html =
      '<p>See <a href="/blog/cmssy-vs-contentful">the comparison</a>, ' +
      "<a class='x' href='/pricing'>pricing</a>, " +
      '<a href="https://www.contentful.com" rel="nofollow">Contentful</a> and ' +
      '<a href="#faq">the FAQ</a>.</p><img src="/pricing.png">';
    expect(localizeHtmlLinks(html, pl)).toBe(
      '<p>See <a href="/pl/blog/cmssy-vs-contentful">the comparison</a>, ' +
        "<a class='x' href='/pl/pricing'>pricing</a>, " +
        '<a href="https://www.contentful.com" rel="nofollow">Contentful</a> and ' +
        '<a href="#faq">the FAQ</a>.</p><img src="/pricing.png">',
    );
  });

  it("finds href after other attributes, even with > inside a value", () => {
    expect(
      localizeHtmlLinks('<a title="a > b" data-href="/x" href="/docs">d</a>', pl),
    ).toBe('<a title="a > b" data-href="/x" href="/pl/docs">d</a>');
  });

  it("is idempotent", () => {
    const once = localizeHtmlLinks('<a href="/pricing">p</a>', pl);
    expect(localizeHtmlLinks(once, pl)).toBe(once);
  });

  it("returns the HTML untouched in the default locale or without one", () => {
    const html = '<a href="/pricing">p</a>';
    expect(localizeHtmlLinks(html, en)).toBe(html);
    expect(localizeHtmlLinks(html, undefined)).toBe(html);
    expect(localizeHtmlLinks("", pl)).toBe("");
  });
});
