import { NextResponse, type NextRequest } from "next/server";
import { resolveCmssyLocale } from "@cmssy/core";
import { applyCmssyCsp, cmssyEditRewrite } from "@cmssy/next/middleware";
import { cmssy } from "@/cmssy/config";
import { localeRoutePath } from "@/lib/locale-route";

// The locale lookup runs on every page request, so it must never hold one up:
// no retries, a short deadline, and on failure the "unknown" route, which
// renders exactly what an unprefixed address did before (lib/locale-route).
// resolveCmssyLocale keeps the workspace locales in memory for a minute.
const LOCALE_LOOKUP = { retry: false as const };
const LOCALE_DEADLINE_MS = 1500;

async function lookupLocale(segments: string[]): Promise<string | undefined> {
  try {
    return await resolveCmssyLocale(cmssy, segments, {
      ...LOCALE_LOOKUP,
      signal: AbortSignal.timeout(LOCALE_DEADLINE_MS),
    });
  } catch {
    return undefined;
  }
}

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

export async function proxy(request: NextRequest) {
  const rewrite = await cmssyEditRewrite(request, cmssy);
  if (rewrite) {
    applyCmssyCsp(rewrite, { editorOrigin: cmssy.editorOrigin });
    return rewrite;
  }

  // Public pages are routed under an internal `[locale]` segment so the
  // document can server-render `<html lang>` (app/[locale]/layout.tsx).
  const { pathname } = request.nextUrl;
  if (isDocsPage(pathname) && wantsMarkdown(request)) {
    const url = request.nextUrl.clone();
    url.pathname = `/docs-md${pathname.replace(/\/+$/, "").slice("/docs".length)}`;
    const response = NextResponse.rewrite(url);
    response.headers.set("vary", "Accept");
    return response;
  }
  const segments = pathname.split("/").filter(Boolean);
  const [defaultLocale, locale] = await Promise.all([
    lookupLocale([]),
    lookupLocale(segments),
  ]);
  const target = localeRoutePath(pathname, locale, defaultLocale);
  if (target === pathname) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = target;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
