import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { docsMarkdownRewrite } from "./docs-negotiation";

const request = (path: string, accept?: string) =>
  new NextRequest(`https://www.cmssy.com${path}`, {
    headers: accept ? { accept } : {},
  });

describe("docsMarkdownRewrite", () => {
  it("rewrites a docs page asked for as Markdown and varies on Accept", () => {
    const response = docsMarkdownRewrite(request("/docs/start/env", "text/markdown"));
    expect(response?.headers.get("x-middleware-rewrite")).toBe(
      "https://www.cmssy.com/docs-md/start/env",
    );
    expect(response?.headers.get("vary")).toBe("Accept");
  });

  it("leaves HTML, wildcard and refused Markdown to the page", () => {
    expect(docsMarkdownRewrite(request("/docs/start/env"))).toBeNull();
    expect(docsMarkdownRewrite(request("/docs/start/env", "*/*"))).toBeNull();
    expect(docsMarkdownRewrite(request("/docs/start/env", "text/markdown, text/html"))).toBeNull();
    expect(docsMarkdownRewrite(request("/docs/start/env", "text/markdown;q=0"))).toBeNull();
    expect(docsMarkdownRewrite(request("/docs/start/env", "text/markdown+xml"))).toBeNull();
  });

  it("keeps Markdown when HTML is refused, and skips pages outside docs", () => {
    expect(docsMarkdownRewrite(request("/docs", "text/markdown, text/html;q=0"))).not.toBeNull();
    expect(docsMarkdownRewrite(request("/pricing", "text/markdown"))).toBeNull();
    expect(docsMarkdownRewrite(request("/docsx", "text/markdown"))).toBeNull();
  });
});
