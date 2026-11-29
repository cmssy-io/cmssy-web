import { unstable_cache } from "next/cache";
import { pageToMarkdown, type MarkdownBlock } from "@/lib/docs-markdown";
import type { BlockData } from "@/lib/docs-markdown/blocks";
import { pickLocalizedValue } from "@/lib/docs-nav";
import { customFieldText } from "@/lib/docs-ui";
import { localizedPath } from "@/lib/locale-path";
import { siteUrl } from "@/lib/site-url";
import {
  blockPlainText,
  docsPages,
  mapWithLimit,
} from "@/services/docs-search";
import {
  CONTENT_TAG,
  readDocsPage,
  readChildPages,
  type ChildPage,
} from "@/services/pages";
import { resolveSiteLocales } from "@/services/site";

const CONCURRENCY = 6;

async function blockData(
  types: Set<string>,
  slug: string,
  locale: string,
): Promise<BlockData> {
  const [limits, section] = await Promise.all([
    types.has("docs-rate-limits")
      ? import("@/lib/limits-server").then(({ fetchPublishedLimits }) => fetchPublishedLimits())
      : null,
    types.has("docs-areas")
      ? import("@/lib/docs-section").then(({ loadDocsSection }) =>
          loadDocsSection(slug.split("/").filter(Boolean), locale, locale),
        )
      : null,
  ]);
  return { limits, areas: section?.areas };
}

async function render(page: ChildPage): Promise<string | null> {
  const loaded = await readDocsPage(page.id);
  if (!loaded) return null;
  const { defaultLocale } = await resolveSiteLocales();
  const blocks = loaded.blocks as MarkdownBlock[];
  const data = await blockData(
    new Set(blocks.map((block) => block.type)),
    page.fullSlug,
    defaultLocale,
  );
  const base = siteUrl();
  return pageToMarkdown(
    {
      title:
        pickLocalizedValue(loaded.displayName, defaultLocale, defaultLocale) ||
        page.fullSlug,
      description: pickLocalizedValue(
        loaded.seoDescription,
        defaultLocale,
        defaultLocale,
      ),
      url: `${base}${localizedPath(page.fullSlug, defaultLocale, defaultLocale)}`,
      lastUpdated: customFieldText(page.customFields, "lastUpdated"),
      blocks,
    },
    {
      base,
      locale: defaultLocale,
      fallbackLocale: defaultLocale,
      fallback: blockPlainText,
      data,
    },
  );
}

async function findPage(slug: string): Promise<ChildPage | null> {
  const parent = slug.slice(0, slug.lastIndexOf("/")) || "/";
  const siblings = await readChildPages(parent);
  return siblings.find((page) => page.fullSlug === slug) ?? null;
}

/** One published docs page as Markdown, or null when there is none. */
export function loadDocsMarkdown(slug: string): Promise<string | null> {
  return unstable_cache(
    async () => {
      const page = await findPage(slug);
      return page ? render(page) : null;
    },
    ["cmssy-docs-markdown", slug],
    { tags: [CONTENT_TAG], revalidate: 3600 },
  )();
}

/** Every docs page in tree order, for llms-full.txt. */
export function loadAllDocsMarkdown(): Promise<string> {
  return unstable_cache(
    async () => {
      // docsPages walks the children of /docs, not /docs itself.
      const root = await findPage("/docs");
      const pages = [...(root ? [root] : []), ...(await docsPages())];
      const documents = await mapWithLimit(pages, CONCURRENCY, render);
      return documents.filter(Boolean).join("\n");
    },
    ["cmssy-docs-markdown-all"],
    { tags: [CONTENT_TAG], revalidate: 3600 },
  )();
}
