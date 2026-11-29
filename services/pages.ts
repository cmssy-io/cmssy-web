import { cache } from "react";
import { unstable_cache } from "next/cache";
import { print } from "graphql";
import { createCmssyClient } from "@cmssy/react";
import type { CmssyPageData, CmssyPageSummary } from "@cmssy/react";
import { nextRetryMode, type CmssyDataCacheOptions } from "@cmssy/next";
import { cmssy } from "@/cmssy/config";
import {
  PublicDocsPageDocument,
  PublicPageByIdDocument,
  PublicPageIdDocument,
  PublicPagesByTypeDocument,
  PublicPagesDocument,
} from "@/graphql/generated/graphql";
import { degradeOutsideBuild, publicRequest } from "@/services/gateway";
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

const PAGES_BY_TYPE_QUERY = print(PublicPagesByTypeDocument);

/** One tag for everything the CMS can change; the publish webhook clears it. */
export const CONTENT_TAG = "cmssy-content";

/**
 * The SDK's own reads (page, layouts, site locales, forms) join the data cache
 * under the same tag, so the webhook expires them with everything else.
 */
export const CONTENT_CACHE: CmssyDataCacheOptions = { revalidate: 3600 };

/**
 * Direct children of a slug, ordered as in the page tree. `queryScoped` fills
 * in the workspace id, so this needs no id of its own.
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
  const data = await createCmssyClient(cmssy).queryScoped<{
    public?: {
      page?: { byType?: { items?: ChildPage[] } | null } | null;
    } | null;
  }>(
    PAGES_BY_TYPE_QUERY,
    { parentSlug, limit, sortBy: "order_asc" },
    { retry: nextRetryMode() },
  );
  return data?.public?.page?.byType?.items ?? [];
}

export async function listPublicPages(): Promise<CmssyPageSummary[]> {
  try {
    const data = await publicRequest(
      PublicPagesDocument,
      { workspaceSlug: cmssy.workspaceSlug },
      "public pages",
    );
    return data.public.page.list;
  } catch (error) {
    return degradeOutsideBuild<CmssyPageSummary[]>(error, [], "public pages");
  }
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
        const data = await publicRequest(
          PublicPagesDocument,
          { workspaceSlug: cmssy.workspaceSlug },
          "page dates",
        );
        return data.public.page.list.map((page) => ({
          slug: page.slug,
          updatedAt: page.updatedAt,
        }));
      },
      ["cmssy-page-updated-at"],
      { tags: [CONTENT_TAG], revalidate: 3600 },
    )();
    return new Map(
      pages
        .filter((page) => page.updatedAt)
        .map((page) => [normalizeSlug(page.slug), page.updatedAt]),
    );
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

/**
 * The paths to prerender.
 *
 * Deliberately not `listPublicPages`: at runtime that one degrades to an empty list, which
 * a sitemap survives and this does not. Zero params means the catch-all is
 * served on demand and cached by nothing - with a green build, a blank
 * Revalidate column, and no other warning. That is how every route on this site
 * ran uncached through all of v10. Let the build fail instead.
 */
export async function publishedPaths(): Promise<{ path: string[] }[]> {
  const data = await publicRequest(
    PublicPagesDocument,
    { workspaceSlug: cmssy.workspaceSlug },
    "published paths",
  );

  return data.public.page.list
    .filter((page) => page.publishedAt)
    .map((page) => ({ path: (page.slug ?? "").split("/").filter(Boolean) }));
}

export async function getPageById(
  pageId: string,
): Promise<CmssyPageData | null> {
  try {
    const data = await publicRequest(
      PublicPageByIdDocument,
      { workspaceSlug: cmssy.workspaceSlug, pageId },
      "page by id",
    );
    const page = data.public.page.getById;
    if (!page) return null;
    return { id: page.id, blocks: page.publishedBlocks };
  } catch (error) {
    return degradeOutsideBuild(error, null, `page ${pageId}`);
  }
}

export type DocsPage = CmssyPageData & {
  displayName: ChildPage["displayName"];
  seoDescription: ChildPage["seoDescription"];
};

export async function readDocsPage(pageId: string): Promise<DocsPage | null> {
  const data = await publicRequest(
    PublicDocsPageDocument,
    { workspaceSlug: cmssy.workspaceSlug, pageId },
    "docs page",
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
    const data = await publicRequest(
      PublicPageIdDocument,
      {
        workspaceSlug: cmssy.workspaceSlug,
        slug,
        previewSecret: previewSecret ?? null,
      },
      "page id",
    );
    return data.public.page.get ?? null;
  } catch (error) {
    return degradeOutsideBuild(error, null, `page id of ${slug}`);
  }
}
