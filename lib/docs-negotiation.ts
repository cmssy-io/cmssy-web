import { NextResponse, type NextRequest } from "next/server";

function wantsMarkdown(request: NextRequest): boolean {
  const types = (request.headers.get("accept") ?? "")
    .split(",")
    .filter((range) => !/;\s*q\s*=\s*0(?:\.0*)?\s*(?:;|$)/i.test(range))
    .map((range) => range.split(";")[0].trim().toLowerCase());
  return types.includes("text/markdown") && !types.includes("text/html");
}

function isDocsPage(pathname: string): boolean {
  return pathname === "/docs" || pathname.startsWith("/docs/");
}

export function docsMarkdownRewrite(request: NextRequest): NextResponse | null {
  const { pathname } = request.nextUrl;
  if (!isDocsPage(pathname) || !wantsMarkdown(request)) return null;
  const url = request.nextUrl.clone();
  url.pathname = `/docs-md${pathname.replace(/\/+$/, "").slice("/docs".length)}`;
  const response = NextResponse.rewrite(url);
  response.headers.set("vary", "Accept");
  return response;
}
