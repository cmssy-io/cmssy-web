import { cache } from "react";
import { unstable_cache } from "next/cache";
import { print } from "graphql";
import {
  fetchAllCmssyPageSummaries,
  typedOperation,
  type CmssyPageData,
  type CmssyPageSummary,
} from "@cmssy/core";
import type { PageItem } from "@cmssy/types";
import { nextRetryMode, type CmssyDataCacheOptions } from "@cmssy/next";
import { cmssy } from "@/cmssy/config";
import {
  PublicDocsPageDocument,
  PublicPageIdDocument,
  PublicPagesByTypeDocument,
  type PublicPagesByTypeQueryVariables,
} from "@/graphql/generated/graphql";
import { degradeOutsideBuild, delivery } from "@/services/gateway";
import type { PageCustomField } from "@/lib/docs-ui";

/** A published child page, in the order the CMS tree puts it. */
export type ChildPage = {
  id: string;
  fullSlug: string;
  pageType?: string | null;
  displayName?: Record<string, string> | string | null;
  seoDescription?: Record<string, string> | string | null;
  /** A section root carries the shell's own copy here (see lib/docs-ui.ts). */
  customFields?: PageCustomField[] | null;
};

// Both the blog and docs need the raw translation maps. The SDK's
// pages.list resolves titles and descriptions to one language.
type PageListVariables = Partial<Omit<PublicPagesByTypeQueryVariables, "workspaceId">> & {
  parentSlug: string;
  limit: number;
};
type PageList = { items: PageItem[]; total: number; hasMore: boolean };
const PAGES_BY_TYPE_QUERY = typedOperation<
  { public: { page: { byType: PageList } } },
  PageListVariables
>(print(PublicPagesByTypeDocument));

export async function readPageList(variables: PageListVariables) {
  const data = await delivery.graphql.query(PAGES_BY_TYPE_QUERY, variables, {
    retry: nextRetryMode(),
  });
  return data?.public?.page?.byType;
}

/** One tag for everything the CMS can change; the publish webhook clears it. */
export const CONTENT_TAG = "cmssy-content";

/**
 * The SDK's own reads (page, layouts, site locales, forms) join the data cache
 * under the same tag, so the webhook expires them with everything else.
 */
export const CONTENT_CACHE: CmssyDataCacheOptions = { revalidate: 3600 };

/**
 * Direct children of a slug in page-tree order. The client scopes the query.
 *
 * Cached twice on purpose. `cache` dedupes within one render - the nav is
 * asked for the same section by the page and its metadata - and
 * `unstable_cache` keeps it across renders, because the delivery API budgets
 * 600 slots a minute per IP (a query costs ceil(cost / 500) slots) and a
 * serverless region or a build shares one IP. A cold
 * docs page used to fan out a dozen queries; a burst of them is what turned
 * into 429s and 500-ed the page (CMS-1052).
 *
 * At runtime a failure degrades to an empty list - a section without a
 * sidebar still reads - but it is thrown inside `unstable_cache`, so the empty
 * list is never stored for the hour, and it is logged: a silently empty nav
 * looks like a content problem and sends whoever debugs it to the CMS instead
 * of the delivery API. During `next build` it fails the build instead, so an
 * empty nav is never prerendered (CMS-2268). `readChildPages` is the same read
 * without the fallback, for callers that cache what they build from it.
 */
export const readChildPages = cache(
  (parentSlug: string, limit = 100): Promise<ChildPage[]> =>
    unstable_cache(
      () => childPagesInFlight(parentSlug, limit),
      ["cmssy-child-pages", parentSlug, String(limit)],
      { tags: [CONTENT_TAG], revalidate: 3600 },
    )(),
);

export const listChildPages = cache(
  async (parentSlug: string, limit = 100): Promise<ChildPage[]> => {
    try {
      return await readChildPages(parentSlug, limit);
    } catch (error) {
      return degradeOutsideBuild<ChildPage[]>(
        error,
        [],
        `child pages of ${parentSlug}`,
      );
    }
  },
);

const inFlightChildPages = new Map<string, Promise<ChildPage[]>>();

function childPagesInFlight(
  parentSlug: string,
  limit: number,
): Promise<ChildPage[]> {
  const key = `${parentSlug}\u0000${limit}`;
  const pending = inFlightChildPages.get(key);
  if (pending) return pending;
  const started = fetchChildPages(parentSlug, limit).finally(() =>
    inFlightChildPages.delete(key),
  );
  inFlightChildPages.set(key, started);
  return started;
}

async function fetchChildPages(
  parentSlug: string,
  limit: number,
): Promise<ChildPage[]> {
  const first = await scanChildren(parentSlug, limit);
  if (!first.paginated) return first.pages;

  // An item moved beyond the limit can shift offsets without changing
  // the total or repeating an ID. Docs also resolve pages by full slug.
  const next = await scanChildren(parentSlug, limit);
  if (
    first.pages.length !== next.pages.length ||
    first.pages.some((page, index) => {
      const current = next.pages[index];
      return page.id !== current?.id || page.fullSlug !== current.fullSlug;
    })
  ) {
    throw new Error("cmssy: child page order or slug changed");
  }
  return next.pages;
}

async function scanChildren(parentSlug: string, limit: number) {
  // Delivery caps byType at 50 even when the sidebar requests 100 links.
  const pages: ChildPage[] = [];
  const ids = new Set<string>();
  const slugs = new Set<string>();
  let total: number | undefined;
  let batches = 0;
  while (pages.length < limit) {
    batches++;
    const result = await readPageList({
      parentSlug,
      limit: Math.min(limit - pages.length, 50),
      offset: pages.length,
      sortBy: "order_asc",
    });
    // Offset pagination can repeat or skip children if the tree changes.
    // Fail inside the cache so the next render can start a fresh scan.
    if (
      !result ||
      (result.hasMore && !result.items.length) ||
      (total !== undefined && total !== result.total)
    ) {
      throw new Error("cmssy: incomplete child page list");
    }
    total = result.total;
    for (const page of result.items) {
      if (ids.has(page.id) || slugs.has(page.fullSlug)) {
        throw new Error("cmssy: incomplete child page list");
      }
      ids.add(page.id);
      slugs.add(page.fullSlug);
      pages.push(page);
    }
    if (!result.hasMore) break;
  }
  if (total !== undefined && pages.length !== Math.min(limit, total)) {
    throw new Error("cmssy: incomplete child page list");
  }
  return { pages, paginated: batches > 1 };
}

const readPublishedSummaries = cache(() =>
  fetchAllCmssyPageSummaries(cmssy, { retry: nextRetryMode(), verifyRoutes: true }),
);

// A failed continuation must never become a successful empty sitemap.
export async function listPublicPages(): Promise<CmssyPageSummary[]> {
  return readPublishedSummaries();
}

/**
 * When each published page last changed, by slug - the same list the sitemap
 * reads, so a post's JSON-LD dateModified and its sitemap lastmod agree.
 * One list read per hour (cached under the content tag, cleared on publish),
 * not one per page; a failure degrades to "unknown" outside the build.
 */
const readPageUpdatedAt = cache(async (): Promise<Map<string, string>> => {
  try {
    const pages = await unstable_cache(
      async () => {
        const pages = await readPublishedSummaries();
        return pages.map((page) => ({
          slug: page.slug,
          updatedAt: page.updatedAt,
        }));
      },
      ["cmssy-page-updated-at"],
      { tags: [CONTENT_TAG], revalidate: 3600 },
    )();
    const dates = new Map<string, string>();
    for (const { slug, updatedAt } of pages) {
      if (updatedAt) dates.set(normalizeSlug(slug), updatedAt);
    }
    return dates;
  } catch (error) {
    return degradeOutsideBuild(error, new Map<string, string>(), "page dates");
  }
});

function normalizeSlug(slug: string | null | undefined): string {
  const trimmed = (slug ?? "").split("/").filter(Boolean).join("/");
  return `/${trimmed}`;
}

export async function pageUpdatedAt(
  slug: string | null | undefined,
): Promise<string | undefined> {
  return (await readPageUpdatedAt()).get(normalizeSlug(slug));
}

// A failed read must abort the build. Returning no paths would silently
// disable prerendering for every route in the catch-all.
export async function publishedPaths(): Promise<{ path: string[] }[]> {
  const pages = await readPublishedSummaries();
  return pages
    .filter((page) => page.publishedAt)
    .map((page) => ({ path: (page.slug ?? "").split("/").filter(Boolean) }));
}

export async function getPageById(
  pageId: string,
): Promise<CmssyPageData | null> {
  try {
    return await delivery.pages.getById(pageId, { retry: nextRetryMode() });
  } catch (error) {
    return degradeOutsideBuild(error, null, `page ${pageId}`);
  }
}

export type DocsPage = CmssyPageData & {
  displayName: ChildPage["displayName"];
  seoDescription: ChildPage["seoDescription"];
};

export async function readDocsPage(pageId: string): Promise<DocsPage | null> {
  const data = await delivery.graphql.query(
    PublicDocsPageDocument,
    { workspaceSlug: cmssy.workspaceSlug, pageId },
    { retry: nextRetryMode() },
  );
  const page = data.public.page.getById;
  if (!page) return null;
  return {
    id: page.id,
    blocks: page.publishedBlocks,
    displayName: page.displayName as ChildPage["displayName"],
    seoDescription: page.seoDescription as ChildPage["seoDescription"],
  };
}

export async function getPageId(
  slug: string,
  previewSecret?: string,
): Promise<{ id: string } | null> {
  try {
    const data = await delivery.graphql.query(
      PublicPageIdDocument,
      {
        workspaceSlug: cmssy.workspaceSlug,
        slug,
        previewSecret: previewSecret ?? null,
      },
      { retry: nextRetryMode(), cache: previewSecret ? "no-store" : undefined },
    );
    return data.public.page.get ?? null;
  } catch (error) {
    return degradeOutsideBuild(error, null, `page id of ${slug}`);
  }
}
