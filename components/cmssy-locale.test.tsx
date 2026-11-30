import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CmssyLink } from "./cmssy-locale";

const pl = { current: "pl", default: "en", enabled: ["en", "pl", "de", "fr", "es"] };

function hrefOf(href: string, locale = pl) {
  const html = renderToStaticMarkup(
    <CmssyLink href={href} locale={locale}>
      x
    </CmssyLink>,
  );
  return /href="([^"]*)"/.exec(html)?.[1];
}

describe("CmssyLink", () => {
  it("prefixes a page link with the reader's locale", () => {
    expect(hrefOf("/docs/start")).toBe("/pl/docs/start");
  });

  it("leaves a markdown file unprefixed, where it is served", () => {
    expect(hrefOf("/docs/start/how-it-works.md")).toBe(
      "/docs/start/how-it-works.md",
    );
  });

  it("leaves every link alone in the default locale", () => {
    expect(hrefOf("/docs/start", { ...pl, current: "en" })).toBe("/docs/start");
  });
});
