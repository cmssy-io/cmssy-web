import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CmssyError, CmssyGraphqlError, CmssyRequestError } from "@cmssy/core";
import { NEXT_BUILD_PHASE } from "@cmssy/next";

const pageById = vi.fn();
const pageTree = vi.fn();
const graphqlRequest = vi.fn();
const summaries = vi.fn();

vi.mock("react", async (importActual) => ({
  ...(await importActual<typeof import("react")>()),
  cache: <F>(fn: F) => fn,
}));

vi.mock("next/cache", () => ({
  unstable_cache: (fn: () => unknown) => fn,
}));

vi.mock("@/cmssy/config", () => ({
  cmssy: { org: "cmssy", workspaceSlug: "cmssy", apiUrl: "https://api.test/graphql" },
}));

vi.mock("@cmssy/core", async (importActual) => ({
  ...(await importActual<typeof import("@cmssy/core")>()),
  fetchAllCmssyPageSummaries: (...args: unknown[]) => summaries(...args),
  createClient: () => ({
    graphql: { query: graphqlRequest },
    pages: { getById: pageById, tree: pageTree },
  }),
}));

const {
  readPageTree,
  listChildPages,
  getPageId,
  getPageById,
  listPublicPages,
  publishedPaths,
  pageUpdatedAt,
} = await import("./pages");

const throttled = new Error("cmssy: request failed (429)");

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  pageById.mockReset();
  pageTree.mockReset();
  graphqlRequest.mockReset();
  summaries.mockReset();
});

describe("listChildPages during next build (CMS-2268)", () => {
  const child = {
    id: "a",
    fullSlug: "/docs/a",
    pageType: "doc",
    displayName: "A",
    translations: {
      displayName: { en: "A", pl: "Tytuł" },
      seoDescription: { pl: "Opis" },
    },
    customFields: [{ fieldKey: "featured", value: true }],
    children: [],
  };
  const entry = {
    id: child.id,
    fullSlug: child.fullSlug,
    pageType: "doc",
    ...child.translations,
    customFields: child.customFields,
  };

  it("fails the build when the read is throttled", async () => {
    vi.stubEnv("NEXT_PHASE", NEXT_BUILD_PHASE);
    pageTree.mockRejectedValue(throttled);

    await expect(listChildPages("/docs")).rejects.toBe(throttled);
  });

  it("degrades to an empty nav and logs it at runtime", async () => {
    pageTree.mockRejectedValue(throttled);

    await expect(listChildPages("/docs")).resolves.toEqual([]);
    expect(console.error).toHaveBeenCalledWith(
      "[cmssy-web] child pages of /docs could not be fetched",
      throttled,
    );
  });

  it("uses a single cursor scan for the requested child limit and keeps all translations", async () => {
    pageTree.mockResolvedValue([child]);
    expect(await listChildPages("/docs", 75)).toEqual([entry]);
    expect(pageTree).toHaveBeenCalledExactlyOnceWith({
      parent: "/docs",
      depth: 1,
      limit: 75,
      maxNodes: 1000,
      pagination: "cursor",
      retry: "interactive",
    });
  });

  it("keeps a deep navigation read separate from siblings with the same parent", async () => {
    const nested = { ...child, id: "b", fullSlug: "/docs/a/b" };
    pageTree.mockImplementation(async ({ depth }) =>
      depth === 1 ? [child] : [{ ...child, children: [nested] }],
    );
    const [children, tree] = await Promise.all([
      listChildPages("/docs"),
      readPageTree("/docs"),
    ]);
    expect(children).toEqual([entry]);
    expect(tree).toEqual([
      {
        page: entry,
        children: [
          { page: { ...entry, id: "b", fullSlug: nested.fullSlug }, children: [] },
        ],
      },
    ]);
    expect(pageTree).toHaveBeenCalledTimes(2);
    expect(pageTree).toHaveBeenCalledWith({
      parent: "/docs",
      depth: 8,
      limit: 100,
      maxNodes: 1000,
      pagination: "cursor",
      retry: "interactive",
    });
  });

  function membership(rows: { id: string; slug: string; parentId: string | null }[], includeRoot = true) {
    const pages = includeRoot ? [{ id: "index", slug: "/docs", parentId: null }, ...rows] : rows;
    graphqlRequest.mockImplementation(async (_, { after }) => {
      const start = Number(after ?? 0);
      const hasMore = start + 100 < pages.length;
      const items = pages.slice(start, start + 100).map((page) => ({ ...page, order: 0 }));
      return { public: { page: { listPage: {
        items, hasMore, nextCursor: hasMore ? String(start + 100) : null,
      } } } };
    });
  }

  it("reads a large docs tree in bounded sections when one tree cannot fit", async () => {
    summaries.mockResolvedValueOnce([{ id: "blog", slug: "/blog", updatedAt: "2026-12-01" }])
      .mockResolvedValueOnce([{ id: "blog", slug: "/blog", updatedAt: "2026-12-02" }]);
    const sections = Array.from({ length: 11 }, (_, i) => ({
      ...child, id: String(i), fullSlug: "/docs/" + i,
    }));
    pageTree.mockImplementation(async ({ parent, depth }) => {
      if (parent === "/docs") {
        if (depth > 1) throw new CmssyError("PAGINATION_ERROR", "cmssy: page tree exceeds maxNodes");
        return sections;
      }
      return Array.from({ length: 90 }, (_, i) => ({
        ...child, id: parent + "/" + i, fullSlug: parent + "/" + i,
      }));
    });
    membership([
      { id: "blog", slug: "/blog", parentId: null },
      ...sections.flatMap(({ id, fullSlug }) => [
        { id, slug: fullSlug, parentId: "index" },
        ...Array.from({ length: 90 }, (_, i) => ({
          id: fullSlug + "/" + i, slug: fullSlug + "/" + i, parentId: id,
        })),
      ]),
    ]);
    const tree = await readPageTree("/docs", 2);
    expect(summaries).not.toHaveBeenCalled();
    expect(graphqlRequest).toHaveBeenCalledTimes(11);
    expect(tree).toHaveLength(11);
    expect(tree.flatMap((area) => area.children)).toHaveLength(990);
    expect(tree[10].children[89].page.fullSlug).toBe("/docs/10/89");
  });

  it("keeps published children of an unpublished navigation root", async () => {
    membership([{ id: "a", slug: "/docs/a", parentId: "index" }], false);
    pageTree.mockImplementation(async ({ parent, depth }) => {
      if (parent !== "/docs") return [];
      if (depth > 1) throw new CmssyError("PAGINATION_ERROR", "cmssy: page tree exceeds maxNodes");
      return [child];
    });
    const tree = await readPageTree("/docs", 2);
    expect(tree.map(({ page }) => page.id)).toEqual(["a"]);
  });

  it("rejects a whole branch moved to a different unpublished parent", async () => {
    membership([{ id: "a", slug: "/docs/a", parentId: "archive" }], false);
    pageTree.mockImplementation(async ({ parent, depth }) => {
      if (parent !== "/docs") return [];
      if (depth > 1) throw new CmssyError("PAGINATION_ERROR", "cmssy: page tree exceeds maxNodes");
      // The move happened after replay, before the independent list read.
      return graphqlRequest.mock.calls.length ? [] : [child];
    });
    await expect(readPageTree("/docs", 2)).rejects.toThrow("order or slug changed");
    expect(pageTree).toHaveBeenLastCalledWith(expect.objectContaining({
      parent: "/docs", depth: 1, cache: "no-store",
    }));
  });

  it("rejects a page that moves between sections during a split read", async () => {
    const b = { ...child, id: "b", fullSlug: "/docs/b" };
    const moved = { ...child, id: "moved", fullSlug: "/docs/a/moved" };
    membership([
      ...[child, b].map(({ id, fullSlug }) => ({ id, slug: fullSlug, parentId: "index" })),
      { id: "moved", slug: moved.fullSlug, parentId: child.id },
    ]);
    let movedToA = false;
    pageTree.mockImplementation(async ({ parent, depth }) => {
      if (parent === "/docs") {
        if (depth > 1) throw new CmssyError("PAGINATION_ERROR", "cmssy: page tree exceeds maxNodes");
        return [child, b];
      }
      if (parent === "/docs/a") return movedToA ? [moved] : [];
      movedToA = true;
      return [];
    });
    await expect(readPageTree("/docs", 2)).rejects.toThrow("order or slug changed");
  });

  it("detects two moves when both section scans miss the same page", async () => {
    const sections = ["a", "b", "c"].map((id) => ({ ...child, id, fullSlug: "/docs/" + id }));
    let home = "/docs/c";
    let revision = 0;
    membership([
      ...sections.map(({ id, fullSlug }) => ({ id, slug: fullSlug, parentId: "index" })),
      { id: "moved", slug: "/permalink", parentId: "a" },
    ]);
    pageTree.mockImplementation(async ({ parent, depth }) => {
      if (parent === "/docs") {
        if (depth > 1) throw new CmssyError("PAGINATION_ERROR", "cmssy: page tree exceeds maxNodes");
        return sections;
      }
      const rows = parent === home ? [{ ...child, id: "moved", fullSlug: "/permalink" }] : [];
      if (parent === "/docs/b" && revision === 0) {
        home = "/docs/b";
        revision++;
      } else if (parent === "/docs/a" && revision === 1) {
        home = "/docs/a";
        revision++;
      }
      return rows;
    });
    await expect(readPageTree("/docs", 2)).rejects.toThrow("order or slug changed");
    expect(revision).toBe(2);
  });

  it.each(["renamed sibling", "reordered siblings"])("rejects %s across cursor windows", async (change) => {
    const items = Array.from({ length: 51 }, (_, i) => ({
      ...child, id: String(i), fullSlug: "/docs/a/" + i,
    }));
    const changed = [...items];
    if (change === "renamed sibling") changed[0] = { ...items[0], fullSlug: "/docs/a/new" };
    else changed.reverse();
    pageTree.mockResolvedValueOnce([{ ...child, children: items }]).mockResolvedValueOnce(changed);
    await expect(readPageTree("/docs")).rejects.toThrow("order or slug changed");
    expect(pageTree).toHaveBeenLastCalledWith(expect.objectContaining({ parent: "/docs/a", depth: 1 }));
  });

  it("never caches partial navigation after a continuation fails", async () => {
    pageTree.mockRejectedValueOnce(throttled).mockResolvedValueOnce([child]);
    await expect(readPageTree("/docs")).rejects.toBe(throttled);
    await expect(readPageTree("/docs")).resolves.toEqual([{ page: entry, children: [] }]);
    expect(pageTree).toHaveBeenCalledTimes(2);
  });

  it("shares one request between concurrent reads of the same section", async () => {
    let release: (value: unknown) => void = () => {};
    pageTree.mockReturnValue(
      new Promise((resolve) => {
        release = resolve;
      }),
    );
    const reads = Promise.all([listChildPages("/docs"), listChildPages("/docs")]);
    release([child]);
    await expect(reads).resolves.toEqual([[entry], [entry]]);
    expect(pageTree).toHaveBeenCalledTimes(1);
  });

  it("lets a build wait out a throttled read instead of failing on the first 429", async () => {
    vi.stubEnv("NEXT_PHASE", NEXT_BUILD_PHASE);
    pageTree.mockResolvedValue([]);
    await listChildPages("/docs");
    expect(pageTree).toHaveBeenCalledWith(expect.objectContaining({ retry: "build" }));
  });

  it("forgets a failed read, so the next one asks again", async () => {
    pageTree.mockRejectedValueOnce(throttled).mockResolvedValueOnce([child]);
    await expect(listChildPages("/docs")).resolves.toEqual([]);
    await expect(listChildPages("/docs")).resolves.toEqual([entry]);
    expect(pageTree).toHaveBeenCalledTimes(2);
  });

  it("does not share a request between two limits of one section", async () => {
    pageTree.mockResolvedValue([]);
    await Promise.all([listChildPages("/docs", 10), listChildPages("/docs", 20)]);
    expect(pageTree).toHaveBeenCalledTimes(2);
  });

  it("asks again once the earlier read has settled", async () => {
    pageTree.mockResolvedValue([]);
    await listChildPages("/docs");
    await listChildPages("/docs");
    expect(pageTree).toHaveBeenCalledTimes(2);
  });

  it("does not share a request between two sections", async () => {
    pageTree.mockResolvedValue([]);
    await Promise.all([listChildPages("/docs"), listChildPages("/blog")]);
    expect(pageTree).toHaveBeenCalledTimes(2);
  });
});

describe("page reads during next build (CMS-2268)", () => {
  it("fails the build instead of prerendering a missing page", async () => {
    vi.stubEnv("NEXT_PHASE", NEXT_BUILD_PHASE);
    graphqlRequest.mockRejectedValue(throttled);

    await expect(getPageId("/pricing")).rejects.toBe(throttled);
  });

  it("reads a failure as no page at runtime", async () => {
    graphqlRequest.mockRejectedValue(throttled);

    await expect(getPageId("/pricing")).resolves.toBeNull();
  });
});

describe("paginated published summaries (CMS-2479)", () => {
  it("uses the last batch for the sitemap, prerendering and dates", async () => {
    const rows = Array.from({ length: 101 }, (_, index) => ({
      id: String(index),
      slug: "/docs/" + index,
      updatedAt: "2026-12-10T00:00:00Z",
      publishedAt: index === 1 ? null : "2026-11-30T00:00:00Z",
    }));
    summaries.mockResolvedValue(rows);
    expect(await listPublicPages()).toEqual(rows);
    const paths = await publishedPaths();
    expect(paths).toHaveLength(100);
    expect(paths.at(-1)).toEqual({ path: ["docs", "100"] });
    expect(await pageUpdatedAt("/docs/100/")).toBe(rows[100].updatedAt);
    expect(summaries).toHaveBeenCalledWith(
      expect.objectContaining({ org: "cmssy", workspaceSlug: "cmssy" }),
      expect.objectContaining({ retry: expect.anything(), verifyRoutes: true }),
    );
  });

  it("never serves an empty sitemap when a continuation fails", async () => {
    summaries.mockRejectedValue(throttled);
    await expect(listPublicPages()).rejects.toBe(throttled);
    expect(graphqlRequest).not.toHaveBeenCalled();
  });

  async function mockScans(...scans: { id: string; slug: string; publishedAt?: string }[][]) {
    const core = await vi.importActual<typeof import("@cmssy/core")>("@cmssy/core");
    const fetch = vi.fn();
    for (const scan of scans) {
      for (let offset = 0; offset < scan.length; offset += 100) {
        const items = scan.slice(offset, offset + 100).map((page, order) => ({
          ...page, order: order + offset, updatedAt: null, publishedAt: page.publishedAt ?? null,
        }));
        const hasMore = offset + 100 < scan.length;
        const listPage = { items, hasMore, nextCursor: hasMore ? "next" : null };
        fetch.mockResolvedValueOnce(Response.json({ data: { public: { page: { listPage } } } }));
      }
    }
    summaries.mockImplementationOnce((config, options) =>
      core.fetchAllCmssyPageSummaries(config, { ...options, fetch }),
    );
  }

  it("rejects a torn multi-window read even if the second list has the same size", async () => {
    const rows = Array.from({ length: 101 }, (_, i) => ({ id: String(i), slug: "/" + i, publishedAt: "2026-12-01" }));
    await mockScans(rows, [
      { id: "older-draft", slug: "/new" }, ...rows.slice(1),
    ]);
    await expect(publishedPaths()).rejects.toThrow(/changed/i);
  });

  it("never prerenders the first 100 pages when a promised continuation disappears", async () => {
    const core = await vi.importActual<typeof import("@cmssy/core")>("@cmssy/core");
    const rows = Array.from({ length: 100 }, (_, i) => ({
      id: String(i), slug: "/" + i, publishedAt: "2026-12-01", order: i,
    }));
    const response = (items: typeof rows, nextCursor: string | null) =>
      Response.json({ data: { public: { page: {
        listPage: { items, hasMore: !!nextCursor, nextCursor },
      } } } });
    const fetch = vi.fn()
      .mockResolvedValueOnce(response(rows, "next"))
      .mockResolvedValueOnce(response([], null))
      .mockResolvedValueOnce(response(rows, "next"))
      .mockResolvedValueOnce(response([], null));
    summaries.mockImplementationOnce((config, options) =>
      core.fetchAllCmssyPageSummaries(config, { ...options, fetch }),
    );
    await expect(publishedPaths()).rejects.toThrow(/empty continuation/i);
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it("does not risk a second request for exactly one full batch", async () => {
    const rows = Array.from({ length: 100 }, (_, i) => ({ id: String(i), slug: "/" + i }));
    summaries.mockResolvedValueOnce(rows).mockRejectedValueOnce(throttled);
    expect(await listPublicPages()).toEqual(rows);
    expect(summaries).toHaveBeenCalledTimes(1);
  });

  it("accepts a republish and editor reorder when the routes remain the same", async () => {
    const rows = Array.from({ length: 101 }, (_, i) => ({
      id: String(i), slug: "/" + i, publishedAt: "2026-12-01",
    }));
    const current = [{ ...rows[100], publishedAt: "2026-12-14" }, ...rows.slice(0, 100)];
    await mockScans(rows, current);
    const paths = await publishedPaths();
    expect(paths).toHaveLength(101);
    expect(paths[0]).toEqual({ path: ["100"] });
  });

  it("rejects a renamed route even if no IDs change", async () => {
    const rows = Array.from({ length: 101 }, (_, i) => ({ id: String(i), slug: "/" + i }));
    await mockScans(rows, [
      { ...rows[0], slug: "/renamed" }, ...rows.slice(1),
    ]);
    await expect(listPublicPages()).rejects.toThrow(/changed/i);
  });

  it("skips the consistency read when all pages fit in a single short batch", async () => {
    summaries.mockResolvedValue([]);
    expect(await listPublicPages()).toEqual([]);
    expect(summaries).toHaveBeenCalledTimes(1);
  });

  const unsupported = 'Cannot query field "listPage" on type "PublicPageQueries".';
  it.each([
    new CmssyGraphqlError(unsupported, [{ message: unsupported }]),
    new CmssyRequestError("cmssy: request failed (400) - " + unsupported, 400),
  ])("requires the paginated schema even when the legacy field exists", async (error) => {
    summaries.mockRejectedValue(error);
    await expect(listPublicPages()).rejects.toBe(error);
    await expect(publishedPaths()).rejects.toBe(error);
    expect(graphqlRequest).not.toHaveBeenCalled();
  });

  it("does not fall back for unrelated schema or transport errors", async () => {
    const error = new CmssyRequestError(unsupported, 503);
    summaries.mockRejectedValue(error);
    await expect(listPublicPages()).rejects.toBe(error);
    expect(graphqlRequest).not.toHaveBeenCalled();
  });

  it("propagates failed batches for prerendering even outside a build", async () => {
    summaries.mockRejectedValue(throttled);
    await expect(publishedPaths()).rejects.toBe(throttled);
  });
});

describe("the other page reads during next build (CMS-2268)", () => {
  it.each([
    ["getPageById", () => getPageById("p1")],
    ["listPublicPages", () => listPublicPages()],
    ["publishedPaths", () => publishedPaths()],
    ["pageUpdatedAt", () => pageUpdatedAt("/")],
  ])("%s fails the build on a throttled read", async (_name, read) => {
    vi.stubEnv("NEXT_PHASE", NEXT_BUILD_PHASE);
    pageById.mockRejectedValue(throttled);
    summaries.mockRejectedValue(throttled);

    await expect(read()).rejects.toBe(throttled);
  });

  it.each([
    ["getPageById", () => getPageById("p1"), null],
    ["pageUpdatedAt", () => pageUpdatedAt("/"), undefined],
  ])("%s degrades at runtime", async (_name, read, fallback) => {
    pageById.mockRejectedValue(throttled);
    summaries.mockRejectedValue(throttled);

    await expect(read()).resolves.toEqual(fallback);
  });
});
