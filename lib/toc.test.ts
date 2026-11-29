import { describe, expect, it } from "vitest";
import { extractTocItems } from "./toc";

describe("extractTocItems", () => {
  it("lists h2 only and still gives h3 an anchor", () => {
    const { html, items } = extractTocItems("<h2>One</h2><h3>Deep</h3><h2>Two</h2>");
    expect(items.map((item) => item.text)).toEqual(["One", "Two"]);
    expect(html).toContain('<h3 id="deep">');
  });
});
