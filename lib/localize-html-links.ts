import { localizeHref } from "@cmssy/core";

/** The block context's `locale`, the same shape the nav's CmssyLink reads. */
export interface HrefLocale {
  current: string;
  default: string;
  enabled: string[];
}

/** First path segments that are not site pages: never given a locale. */
const NON_PAGE_SEGMENTS = new Set(["api", "_next", "cmssy-edit", "docs-md"]);

/** `/logo.svg`, `/docs/x.md`, `/llms.txt`: a file, not a page. */
const FILE_PATH = /\.[a-z0-9]+$/i;

/**
 * One href written in CMS rich text, as a reader of `locale.current` should
 * follow it.
 *
 * Only a root-relative link to a site page changes, and it is prefixed by
 * `localizeHref` - the helper the site's own nav (CmssyLink) uses - so body
 * links and nav links agree. Untouched: the default locale, external and
 * protocol-relative URLs, mailto/tel, anchors, relative paths, paths already
 * led by a locale (an editor linking to another language on purpose), API
 * routes, the editor and markdown routes, and files.
 */
export function localizeContentHref(
  href: string,
  locale: HrefLocale | null | undefined,
): string {
  if (!locale?.current || locale.current === locale.default) return href;
  const value = href.trim();
  if (!value.startsWith("/") || value.startsWith("//")) return href;
  const boundary = value.search(/[?#]/);
  const path = boundary === -1 ? value : value.slice(0, boundary);
  const first = path.split("/")[1] ?? "";
  if (NON_PAGE_SEGMENTS.has(first)) return href;
  if (first && locale.enabled.includes(first)) return href;
  if (FILE_PATH.test(path)) return href;
  return localizeHref(value, locale);
}

// The opening tag of an anchor up to its `href=` value; quoted attribute values
// are skipped whole, so a `>` inside one does not end the tag, and `\shref`
// does not match `data-href`.
const ANCHOR_HREF = /(<a\b(?:"[^"]*"|'[^']*'|[^>])*?\shref=)(["'])(.*?)\2/gi;

/**
 * Every anchor in a CMS HTML fragment, localized with `localizeContentHref`.
 * Rich text is stored once per language, but an internal link in it is
 * written as the default-language address (`/pricing`), which sent a /pl
 * reader to the English page.
 */
export function localizeHtmlLinks(
  html: string,
  locale: HrefLocale | null | undefined,
): string {
  if (!html || !locale?.current || locale.current === locale.default) {
    return html;
  }
  return html.replace(
    ANCHOR_HREF,
    (_match, prefix: string, quote: string, url: string) =>
      `${prefix}${quote}${localizeContentHref(url, locale)}${quote}`,
  );
}
