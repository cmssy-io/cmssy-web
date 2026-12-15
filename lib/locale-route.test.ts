import { describe, expect, it } from "vitest";
import {
  UNKNOWN_LOCALE_SEGMENT,
  retiredLocaleTarget,
  documentLang,
  localeRoutePath,
  visitorPath,
} from "./locale-route";

const locales = { defaultLocale: "en", locales: ["en", "pl", "de", "fr", "es"] };

describe("localeRoutePath", () => {
  it("puts an unprefixed path under the default locale", () => {
    expect(localeRoutePath("/blog/contentful-alternatives", "en", "en")).toBe(
      "/en/blog/contentful-alternatives",
    );
    expect(localeRoutePath("/", "en", "en")).toBe("/en");
  });

  it("leaves a path led by a non-default locale as it is", () => {
    expect(localeRoutePath("/pl/blog/x", "pl", "en")).toBe("/pl/blog/x");
    expect(localeRoutePath("/de", "de", "en")).toBe("/de");
  });

  it("does not turn an explicit default prefix into a duplicate page", () => {
    // splitLocaleFromPath never strips the default, so /en/x stays a 404.
    expect(localeRoutePath("/en/pricing", "en", "en")).toBe("/en/en/pricing");
  });

  it("marks the path as unknown when the locales could not be read", () => {
    expect(localeRoutePath("/pl/blog", undefined, undefined)).toBe(
      `/${UNKNOWN_LOCALE_SEGMENT}/pl/blog`,
    );
    expect(localeRoutePath("/", undefined, undefined)).toBe(
      `/${UNKNOWN_LOCALE_SEGMENT}`,
    );
  });

  it("never rewrites routes that are not site pages", () => {
    for (const path of ["/api/revalidate", "/cmssy-edit/pl/x", "/docs-md/a", "/_next/data"]) {
      expect(localeRoutePath(path, "en", "en")).toBe(path);
    }
  });
});

describe("visitorPath", () => {
  it("drops the default locale segment the proxy added", () => {
    expect(visitorPath("en", ["blog", "x"], locales)).toEqual(["blog", "x"]);
    expect(visitorPath("en", undefined, locales)).toEqual([]);
  });

  it("keeps a non-default locale as the first path segment", () => {
    expect(visitorPath("pl", ["blog", "x"], locales)).toEqual(["pl", "blog", "x"]);
    expect(visitorPath("pl", undefined, locales)).toEqual(["pl"]);
  });

  it("round-trips the explicit default prefix", () => {
    expect(visitorPath("en", ["en", "pricing"], locales)).toEqual(["en", "pricing"]);
  });

  it("drops the unknown marker and keeps a page segment the proxy never saw", () => {
    expect(visitorPath(UNKNOWN_LOCALE_SEGMENT, ["pl", "x"], locales)).toEqual(["pl", "x"]);
    expect(visitorPath("blog", ["v1.2"], locales)).toEqual(["blog", "v1.2"]);
  });

  it("is the inverse of localeRoutePath", () => {
    for (const [pathname, locale] of [
      ["/blog/x", "en"],
      ["/pl/blog/x", "pl"],
      ["/", "en"],
      ["/fr", "fr"],
    ] as const) {
      const [segment, ...rest] = localeRoutePath(pathname, locale, "en")
        .split("/")
        .filter(Boolean);
      const expected = pathname.split("/").filter(Boolean);
      expect(visitorPath(segment!, rest, locales)).toEqual(expected);
    }
  });
});

describe("documentLang", () => {
  it("renders the route locale", () => {
    expect(documentLang("pl", locales)).toBe("pl");
    expect(documentLang("de", locales)).toBe("de");
    expect(documentLang("en", locales)).toBe("en");
  });

  it("falls back to the workspace default for anything else", () => {
    expect(documentLang("blog", locales)).toBe("en");
    expect(documentLang(UNKNOWN_LOCALE_SEGMENT, locales)).toBe("en");
  });

  it("renders no lang when the default is unknown", () => {
    expect(documentLang("pl", { defaultLocale: "", locales: [] })).toBeUndefined();
  });
});

it("redirects retired prefixes only while disabled in Cmssy", () => {
  for (const prefix of ["de", "fr", "es"]) {
    expect(retiredLocaleTarget([prefix], "en", "en")).toBe("/");
    expect(retiredLocaleTarget([prefix, "pricing"], "en", "en")).toBe("/pricing");
    expect(retiredLocaleTarget([prefix], prefix, "en")).toBeNull();
    expect(retiredLocaleTarget([prefix], undefined, "en")).toBeNull();
  }
  expect(retiredLocaleTarget(["design"], "en", "en")).toBeNull();
});
