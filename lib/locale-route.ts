import type { SiteLocales } from "@/lib/locale-path";

/**
 * The public site is routed as `app/[locale]/[[...path]]`, so the document
 * (`<html lang>`) can be rendered by `app/[locale]/layout.tsx` with the right
 * language on the server. The `[locale]` segment is internal: visitors keep
 * the URLs they always had (`/blog/x` in the default language, `/pl/blog/x` in
 * Polish), and `proxy.ts` rewrites an unprefixed address onto the default
 * locale's segment (`/blog/x` -> `/en/blog/x`).
 *
 * The segment only changes when the language does, so the document layout
 * does not remount on an ordinary navigation (which flashed the page unstyled
 * when the document lived under the catch-all, see app/[locale]/layout.tsx).
 */

/**
 * The segment the proxy uses when the workspace locales could not be read. It
 * is never a locale, so the document falls back to the workspace default and
 * the page keeps the whole visitor path - exactly what an unprefixed address
 * meant before.
 */
export const UNKNOWN_LOCALE_SEGMENT = "_";

/** First-level routes that are not site pages and must never be rewritten. */
const UNROUTED_SEGMENTS = new Set(["api", "_next", "cmssy-edit", "docs-md"]);

/**
 * Where the proxy sends a visitor path, given the locale the path resolves to
 * and the workspace default (both undefined when the locales are unknown).
 *
 * - a path already led by a non-default locale (`/pl/x`) is left as it is;
 * - any other path is put under the default locale's segment, which includes
 *   an explicit default prefix (`/en/x` -> `/en/en/x`): that address has never
 *   been a page, and must not become a duplicate of `/x`.
 */
export function localeRoutePath(
  pathname: string,
  locale: string | undefined,
  defaultLocale: string | undefined,
): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] && UNROUTED_SEGMENTS.has(segments[0])) return pathname;
  if (locale && defaultLocale && locale !== defaultLocale && segments[0] === locale) {
    return pathname;
  }
  const marker = defaultLocale || UNKNOWN_LOCALE_SEGMENT;
  const rest = pathname === "/" ? "" : pathname;
  return `/${marker}${rest}`;
}

/**
 * The visitor path back from the route params - what the catch-all received
 * before the `[locale]` segment existed (`["pl", "blog", "x"]` for /pl/blog/x,
 * `["blog", "x"]` for /blog/x). Everything that resolves a page from a path
 * (`createCmssyPage`, metadata, layouts) keeps reading this shape.
 *
 * A segment that is not a non-default locale stays part of the path: an
 * address the proxy does not see (one with a dot in it) arrives with its first
 * page segment in `[locale]`.
 */
export function visitorPath(
  localeSegment: string,
  rest: string[] | undefined,
  locales: SiteLocales,
): string[] {
  const tail = rest ?? [];
  if (
    localeSegment === UNKNOWN_LOCALE_SEGMENT ||
    (localeSegment !== "" && localeSegment === locales.defaultLocale)
  ) {
    return tail;
  }
  return [localeSegment, ...tail];
}

/**
 * The `<html lang>` for a `[locale]` segment: the segment when it is one of
 * the workspace's languages, the workspace default otherwise, nothing when
 * even that is unknown (an empty `lang` is worse than none).
 */
export function documentLang(
  localeSegment: string,
  locales: SiteLocales,
): string | undefined {
  if (
    localeSegment !== UNKNOWN_LOCALE_SEGMENT &&
    locales.locales.includes(localeSegment)
  ) {
    return localeSegment;
  }
  return locales.defaultLocale || undefined;
}

// Retired campaign links keep working until a locale is re-enabled in Cmssy.
export function retiredLocaleTarget(
  segments: string[],
  locale?: string,
  defaultLocale?: string,
) {
  if (!defaultLocale || locale !== defaultLocale || !["de", "fr", "es"].includes(segments[0])) {
    return null;
  }
  return "/" + segments.slice(1).join("/");
}
