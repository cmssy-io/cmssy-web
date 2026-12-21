import { cache } from "react";
import { unstable_cache } from "next/cache";
import { print } from "graphql";
import {
  CmssyError,
  isCmssyError,
  fetchAllCmssyPageSummaries,
  typedOperation,
  type CmssyPageData,
  type CmssyPageSummary,
  type PageTreeNode,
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

// Blog cards use the browser proxy's allowlisted query and raw translations.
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

export type ChildTreeNode = { page: ChildPage; children: ChildTreeNode[] };

function navigationNode(node: PageTreeNode): ChildTreeNode {
  const { id, fullSlug, pageType, translations, customFields, children } = node;
  return {
    page: {
      id,
      fullSlug,
      pageType,
      displayName: translations.displayName,
      seoDescription: translations.seoDescription,
      customFields,
    },
    children: children.map(navigationNode),
  };
}

function verifyOrder(rows: PageTreeNode[], current: PageTreeNode[], deep: boolean) {
  if (
    current.length !== rows.length ||
    rows.some((row, i) => row.id !== current[i].id || row.fullSlug !== current[i].fullSlug)
  ) throw new CmssyError("PAGINATION_ERROR", "cmssy: child page order or slug changed");
  if (deep) rows.forEach((row, i) => verifyOrder(row.children, current[i].children, true));
}

// Two moves can hide the same page from both section scans. In the
// overflow path only, bracket them with independent creation-order reads.
// Use fresh metadata even if the render already requested a sitemap.
async function publishedRevisions() {
  const pages = await fetchAllCmssyPageSummaries(cmssy, {
    retry: nextRetryMode(),
    fetch: (url, init) => fetch(url, { ...init, cache: "no-store" }),
  });
  return JSON.stringify(pages.map(({ id, slug, updatedAt }) => [id, slug, updatedAt]));
}

async function fetchNavigation(parent: string, depth: number, limit: number) {
  const read = (slug: string, levels: number) =>
    delivery.pages.tree({
      parent: slug,
      depth: levels,
      limit,
      maxNodes: 1000,
      pagination: "cursor",
      retry: nextRetryMode(),
    });

  // Preserve the site's depth and sibling limits even when a whole section
  // exceeds the SDK's per-tree budget. Split only the overflowing branch.
  let before: string | undefined;
  const parts: { slug: string; levels: number; rows: PageTreeNode[] }[] = [];
  async function section(slug: string, levels: number): Promise<PageTreeNode[]> {
    try {
      const rows = await read(slug, levels);
      parts.push({ slug, levels, rows });
      return rows;
    } catch (error) {
      if (
        levels <= 1 ||
        !isCmssyError(error, "PAGINATION_ERROR") ||
        error.message !== "cmssy: page tree exceeds maxNodes"
      ) throw error;
      before ??= await publishedRevisions();
      const roots = await section(slug, 1);
      const result: PageTreeNode[] = [];
      for (const root of roots) {
        const children = await section(root.fullSlug, levels - 1);
        result.push({ ...root, children });
      }
      return result;
    }
  }

  const nodes = await section(parent, depth);
  // A move between reads can leave a page out of both sections. Replay
  // successful parts, including empty ones, after assembling a split tree.
  if (before !== undefined) {
    for (const { slug, levels, rows } of parts) {
      verifyOrder(rows, await read(slug, levels), true);
    }
    if (before !== await publishedRevisions()) {
      throw new CmssyError("PAGINATION_ERROR", "cmssy: published pages changed during navigation read");
    }
  }
  const ids = new Set<string>();
  const paths = new Set([parent]);
  const branches = [{ slug: parent, rows: nodes }];
  for (const { slug, rows } of branches) {
    // For an unsplit tree only lists spanning multiple windows need a reread.
    if (before === undefined && rows.length > 50) {
      verifyOrder(rows, await read(slug, 1), false);
    }
    for (const row of rows) {
      if (ids.has(row.id) || paths.has(row.fullSlug))
        throw new CmssyError("PAGINATION_ERROR", "cmssy: duplicate page across sections");
      ids.add(row.id);
      paths.add(row.fullSlug);
      if (row.children.length) branches.push({ slug: row.fullSlug, rows: row.children });
    }
  }
  return nodes.map(navigationNode);
}

const pendingTrees = new Map<string, Promise<ChildTreeNode[]>>();

const navigation = cache((parent: string, depth: number, limit: number) => {
  const key = JSON.stringify([cmssy.org, cmssy.workspaceSlug, parent, depth, limit]);
  return unstable_cache(
    () => {
      const pending = pendingTrees.get(key);
      if (pending) return pending;
      const started = fetchNavigation(parent, depth, limit).finally(() =>
        pendingTrees.delete(key),
      );
      pendingTrees.set(key, started);
      return started;
    },
    ["cmssy-navigation", key],
    { tags: [CONTENT_TAG], revalidate: 3600 },
  )();
});

export function readPageTree(parent: string, depth = 8): Promise<ChildTreeNode[]> {
  return navigation(parent, depth, 100);
}

export async function readChildPages(parent: string, limit = 100): Promise<ChildPage[]> {
  return (await navigation(parent, 1, limit)).map(({ page }) => page);
}

// A failed read must escape the tagged cache before the runtime fallback.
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
