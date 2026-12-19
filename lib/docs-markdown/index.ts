// Docs pages as Markdown, for AI agents and for "Copy page". Built from the
// published blocks on every read, so there is no second copy of the docs.

import { localizeContent, selectPageTitle } from "@/lib/page-title";
import { blockToMarkdown, type BlockData } from "./blocks";
export { htmlToMarkdown, isDocsPath, markdownHref } from "./html";

export type MarkdownBlock = { type: string; content?: unknown };

export type MarkdownPage = {
  title: string;
  description?: string;
  url: string;
  lastUpdated?: string;
  blocks: MarkdownBlock[];
};

export type MarkdownOptions = {
  /** Public origin; site-relative links become absolute against it. */
  base: string;
  locale: string;
  fallbackLocale: string;
  /** Plain text for a block with no Markdown shape of its own. */
  fallback?: (type: string, content: unknown) => string;
  data?: BlockData;
};

const LOCALE_KEY = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;

export function pageToMarkdown(
  page: MarkdownPage,
  options: MarkdownOptions,
): string {
  const { base, locale, fallbackLocale, fallback, data } = options;
  const front = [
    "---",
    `title: ${JSON.stringify(page.title)}`,
    ...(page.description
      ? [`description: ${JSON.stringify(page.description)}`]
      : []),
    `url: ${page.url}`,
    `lang: ${locale}`,
    ...(page.lastUpdated ? [`last_updated: ${page.lastUpdated}`] : []),
    "---",
  ].join("\n");

  const localized = page.blocks.map(({ type, content }) => {
    const keys = Object.keys((content ?? {}) as Record<string, unknown>).filter(
      (key) => LOCALE_KEY.test(key),
    );
    return {
      type,
      content: localizeContent(content, locale, fallbackLocale, [
        ...new Set([locale, fallbackLocale, ...keys]),
      ]),
    };
  });
  const titles = localized.map(
    (block) =>
      selectPageTitle(
        [{ type: block.type, content: { [locale]: block.content } }],
        locale,
        locale,
        [locale],
      )?.text ?? "",
  );
  const titleIndex = titles.findIndex(Boolean);
  const h1 = titles[titleIndex] || page.title;
  const titleHeading = new RegExp(
    `^#{2,6} ${h1.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:\n+|$)`,
  );

  const body = localized
    .map(({ type, content }, index) => {
      const markdown = blockToMarkdown(type, content, base, fallback, { ...data, locale }).trim();
      return index === titleIndex
        ? markdown.replace(titleHeading, "").trim()
        : markdown;
    })
    .filter(Boolean)
    .join("\n\n");

  return `${front}\n\n# ${h1}\n\n${body}\n`;
}

/** Route params to a slug; a rewrite may hand the whole path over as one segment. */
export function docsSlugFromParams(path: string[] | undefined): string | null {
  try {
    const segments = (path ?? [])
      .flatMap((segment) => decodeURIComponent(segment).split("/"))
      .filter(Boolean);
    return ["/docs", ...segments].join("/");
  } catch {
    return null;
  }
}
