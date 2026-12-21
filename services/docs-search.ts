import { unstable_cache } from "next/cache";
import type { BlockPropsSchema } from "@cmssy/types";
import { blocks } from "@/cmssy/blocks";
import { harvestBlockText, joinPageText } from "@/lib/docs-search-text";
import { mapWithLimit } from "@/lib/map-with-limit";
import { flattenTree } from "@/lib/docs-nav";
import {
  CONTENT_TAG,
  getPageById,
  readPageTree,
  type ChildPage,
} from "@/services/pages";

export type DocsSearchBodyEntry = {
  slug: string;
  body: string;
};

const DOCS_ROOT = "/docs";
const CONCURRENCY = 6;

const SCHEMA_BY_TYPE = new Map<string, BlockPropsSchema>(
  blocks.map((block) => [
    block.type,
    (block as { props?: BlockPropsSchema }).props ?? {},
  ]),
);

/** Every published page under /docs, depth-first in tree order. */
export async function docsPages(): Promise<ChildPage[]> {
  return flattenTree(await readPageTree(DOCS_ROOT)).map(({ page }) => page);
}

export { mapWithLimit };

/** A block's prose, for a block the Markdown serializer has no shape for. */
export function blockPlainText(type: string, content: unknown): string {
  return harvestBlockText(SCHEMA_BY_TYPE.get(type), content);
}

function bodyOfPage(
  pageBlocks: { type: string; content?: unknown }[],
  locale: string,
  fallbackLocale: string,
): string {
  const parts = pageBlocks.map((block) => {
    const buckets = block.content as Record<string, unknown> | undefined;
    const localized = buckets?.[locale] ?? buckets?.[fallbackLocale];
    return harvestBlockText(SCHEMA_BY_TYPE.get(block.type), localized);
  });
  return joinPageText(parts);
}

export async function buildDocsSearchBodies(
  locale: string,
  fallbackLocale: string,
): Promise<DocsSearchBodyEntry[]> {
  const pages = await docsPages();
  const entries = await mapWithLimit(pages, CONCURRENCY, async (page) => {
    const loaded = await getPageById(page.id);
    if (!loaded) return null;
    const body = bodyOfPage(
      loaded.blocks as { type: string; content?: unknown }[],
      locale,
      fallbackLocale,
    );
    return body ? { slug: page.fullSlug, body } : null;
  });
  return entries.filter(
    (entry): entry is DocsSearchBodyEntry => entry !== null,
  );
}

export function loadDocsSearchBodies(
  locale: string,
  fallbackLocale: string,
): Promise<DocsSearchBodyEntry[]> {
  return unstable_cache(
    () => buildDocsSearchBodies(locale, fallbackLocale),
    ["cmssy-docs-search-bodies", locale, fallbackLocale],
    { tags: [CONTENT_TAG], revalidate: 3600 },
  )();
}
