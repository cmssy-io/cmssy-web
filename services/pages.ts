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
  NavigationMembershipDocument,
  type NavigationMembershipQuery,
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

type Membership = NavigationMembershipQuery["public"]["page"]["listPage"]["items"][number];

// A move can hide a page from both section scans. Creation-order cursors
// are independent of parent changes. Compare only the rendered branches.
async function verifyMembership(parent: string, depth: number, limit: number, nodes: PageTreeNode[]) {
  const groups = new Map<string, Membership[]>();
  const cursors = new Set<string>();
  const ids = new Set<string>();
  let root: string | undefined;
  let childParent: string | undefined;
  let after: string | undefined;
  do {
    const data: NavigationMembershipQuery = await delivery.graphql.query(
      NavigationMembershipDocument,
      { workspaceSlug: cmssy.workspaceSlug, after },
      { retry: nextRetryMode(), cache: "no-store" },
    );
    const page = data.public.page.listPage;
    for (const item of page.items) {
      if (ids.has(item.id)) throw new CmssyError("PAGINATION_ERROR", "duplicate published page");
      ids.add(item.id);
      if (item.slug === parent) root = item.id;
      if (!item.parentId) continue;
      if (item.id === nodes[0]?.id) childParent = item.parentId;
      const group = groups.get(item.parentId) ?? [];
      group.push(item);
      groups.set(item.parentId, group);
    }
    if (!page.hasMore) break;
    if (!page.items.length || !page.nextCursor || cursors.has(page.nextCursor))
      throw new CmssyError("PAGINATION_ERROR", "invalid navigation cursor");
    after = page.nextCursor;
    cursors.add(after);
  } while (after);

  // byType resolves an unpublished parent by slug. listPage returns only
  // its published children, which all have to agree on the same parent ID.
  if (!root && childParent && !ids.has(childParent)) {
    // An entire section may have moved to another unpublished parent
    // without changing any permalink. Reconfirm the requested slug.
    const anchored = await delivery.pages.tree({
      parent, depth: 1, limit, maxNodes: 1000, pagination: "cursor",
      retry: nextRetryMode(), cache: "no-store",
    });
    verifyOrder(nodes, anchored, false);
    root = childParent;
  }
  if (!root) throw new CmssyError("PAGINATION_ERROR", "missing navigation root");
  function check(id: string, children: PageTreeNode[], levels: number) {
    // Match byType order: editorial rank, then creation time and ID.
    const expected = (groups.get(id) ?? []).sort((a, b) => a.order - b.order).slice(0, limit);
    if (
      children.length !== expected.length ||
      children.some((row, i) => row.id !== expected[i].id || row.fullSlug !== expected[i].slug)
    ) throw new CmssyError("PAGINATION_ERROR", "cmssy: child page order or slug changed");
    if (levels > 1) {
      for (const child of children) check(child.id, child.children, levels - 1);
    }
  }
  check(root, nodes, depth);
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
  if (parts.length > 1) {
    for (const { slug, levels, rows } of parts) {
      verifyOrder(rows, await read(slug, levels), true);
    }
    await verifyMembership(parent, depth, limit, nodes);
  }
  const ids = new Set<string>();
  const paths = new Set([parent]);
  const branches = [{ slug: parent, rows: nodes }];
  for (const { slug, rows } of branches) {
    // For an unsplit tree only lists spanning multiple windows need a reread.
    if (parts.length === 1 && rows.length > 50) {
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
