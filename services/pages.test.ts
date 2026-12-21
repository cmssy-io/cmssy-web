import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CmssyGraphqlError, CmssyRequestError } from "@cmssy/core";
import { NEXT_BUILD_PHASE } from "@cmssy/next";

const pageById = vi.fn();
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
    pages: { getById: pageById },
  }),
}));

const { listChildPages, getPageId, getPageById, listPublicPages, publishedPaths, pageUpdatedAt } = await import("./pages");

const throttled = new Error("cmssy: request failed (429)");

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  pageById.mockReset();
  graphqlRequest.mockReset();
  summaries.mockReset();
});

describe("listChildPages during next build (CMS-2268)", () => {
  const children = (length: number) =>
    Array.from({ length }, (_, i) => ({ id: String(i), fullSlug: "/docs/" + i }));

  it("fails the build when the read is throttled", async () => {
    vi.stubEnv("NEXT_PHASE", NEXT_BUILD_PHASE);
    graphqlRequest.mockRejectedValue(throttled);

    await expect(listChildPages("/docs")).rejects.toBe(throttled);
  });

  it("degrades to an empty nav and logs it at runtime", async () => {
    graphqlRequest.mockRejectedValue(throttled);

    await expect(listChildPages("/docs")).resolves.toEqual([]);
    expect(console.error).toHaveBeenCalledWith(
      "[cmssy-web] child pages of /docs could not be fetched",
      throttled,
    );
  });

  it("reads a docs section past the delivery limit without losing translations", async () => {
    const rows = children(75).map((page, i) => ({
      ...page, displayName: { en: "Page " + i, pl: "Strona " + i },
    }));
    for (let scan = 0; scan < 2; scan++) {
      graphqlRequest
        .mockResolvedValueOnce({ public: { page: { byType: { items: rows.slice(0, 50), total: 75, hasMore: true } } } })
        .mockResolvedValueOnce({ public: { page: { byType: { items: rows.slice(50), total: 75, hasMore: false } } } });
    }
    expect(await listChildPages("/docs", 75)).toEqual(rows);
    expect(graphqlRequest.mock.calls.map(([, variables]) => variables)).toEqual([
      { parentSlug: "/docs", offset: 0, limit: 50, sortBy: "order_asc" },
      { parentSlug: "/docs", offset: 50, limit: 25, sortBy: "order_asc" },
      { parentSlug: "/docs", offset: 0, limit: 50, sortBy: "order_asc" },
      { parentSlug: "/docs", offset: 50, limit: 25, sortBy: "order_asc" },
    ]);
  });

  it("never caches a partial docs section when a continuation fails", async () => {
    graphqlRequest
      .mockResolvedValueOnce({ public: { page: { byType: { items: children(1), hasMore: true } } } })
      .mockRejectedValueOnce(throttled);
    await expect(listChildPages("/docs")).resolves.toEqual([]);
    expect(graphqlRequest).toHaveBeenCalledTimes(2);
  });

  it("rejects a skipped child even when a reordered section fills the limit", async () => {
    vi.stubEnv("NEXT_PHASE", NEXT_BUILD_PHASE);
    const rows = children(101);
    const reordered = [...rows.slice(1), rows[0]];
    for (const items of [
      rows.slice(0, 50), reordered.slice(50, 100),
      reordered.slice(0, 50), reordered.slice(50, 100),
    ]) {
      const byType = { items, total: 101, hasMore: true };
      graphqlRequest.mockResolvedValueOnce({ public: { page: { byType } } });
    }
    await expect(listChildPages("/docs")).rejects.toThrow("child page order or slug changed");
  });

  it.each([
    ["/docs/0", "incomplete child page list"],
    ["/docs/renamed", "child page order or slug changed"],
  ])("rejects a slug change to %s during the second scan with stable IDs", async (fullSlug, error) => {
    vi.stubEnv("NEXT_PHASE", NEXT_BUILD_PHASE);
    const rows = children(51);
    for (const last of [rows[50], { ...rows[50], fullSlug }]) {
      for (const items of [rows.slice(0, 50), [last]]) {
        const byType = { items, total: 51, hasMore: items.length === 50 };
        graphqlRequest.mockResolvedValueOnce({ public: { page: { byType } } });
      }
    }
    await expect(listChildPages("/docs")).rejects.toThrow(error);
  });

  it("rejects a repeated child when a page moves across a batch boundary", async () => {
    vi.stubEnv("NEXT_PHASE", NEXT_BUILD_PHASE);
    const first = children(50);
    graphqlRequest
      .mockResolvedValueOnce({ public: { page: { byType: { items: first, total: 51, hasMore: true } } } })
      .mockResolvedValueOnce({ public: { page: { byType: { items: [{ ...first[49], fullSlug: "/docs/new" }], total: 51, hasMore: false } } } });
    await expect(listChildPages("/docs")).rejects.toThrow("incomplete child page list");
  });

  it("rejects a changed total when a deletion shifts the next batch", async () => {
    vi.stubEnv("NEXT_PHASE", NEXT_BUILD_PHASE);
    const first = children(50);
    graphqlRequest
      .mockResolvedValueOnce({ public: { page: { byType: { items: first, total: 52, hasMore: true } } } })
      .mockResolvedValueOnce({ public: { page: { byType: { items: [{ id: "51", fullSlug: "/docs/51" }], total: 51, hasMore: false } } } });
    await expect(listChildPages("/docs")).rejects.toThrow("incomplete child page list");
  });

  it("shares one request between concurrent reads of the same section", async () => {
    let release: (value: unknown) => void = () => {};
    graphqlRequest.mockReturnValue(
      new Promise((resolve) => {
        release = resolve;
      }),
    );

    const reads = Promise.all([
      listChildPages("/docs"),
      listChildPages("/docs"),
    ]);
    release({
      public: { page: { byType: { items: [{ id: "a", fullSlug: "/docs/a" }] } } },
    });

    expect(await reads).toEqual([
      [{ id: "a", fullSlug: "/docs/a" }],
      [{ id: "a", fullSlug: "/docs/a" }],
    ]);
    expect(graphqlRequest).toHaveBeenCalledTimes(1);
  });

  it("lets a build wait out a throttled read instead of failing on the first 429", async () => {
    vi.stubEnv("NEXT_PHASE", NEXT_BUILD_PHASE);
    graphqlRequest.mockResolvedValue({ public: { page: { byType: { items: [] } } } });

    await listChildPages("/docs");

    expect(graphqlRequest.mock.calls[0]?.[2]).toEqual({ retry: "build" });
  });

  it("reads a visitor's nav in the interactive mode, never the build one", async () => {
    graphqlRequest.mockResolvedValue({ public: { page: { byType: { items: [] } } } });

    await listChildPages("/docs");

    expect(graphqlRequest.mock.calls[0]?.[2]).toEqual({ retry: "interactive" });
  });

  it("forgets a failed read, so the next one asks again", async () => {
    graphqlRequest
      .mockRejectedValueOnce(throttled)
      .mockResolvedValueOnce({
        public: { page: { byType: { items: [{ id: "a", fullSlug: "/docs/a" }] } } },
      });

    await expect(listChildPages("/docs")).resolves.toEqual([]);
    await expect(listChildPages("/docs")).resolves.toEqual([
      { id: "a", fullSlug: "/docs/a" },
    ]);
    expect(graphqlRequest).toHaveBeenCalledTimes(2);
  });

  it("does not share a request between two limits of one section", async () => {
    graphqlRequest.mockResolvedValue({ public: { page: { byType: { items: [] } } } });

    await Promise.all([listChildPages("/docs", 10), listChildPages("/docs", 20)]);

    expect(graphqlRequest).toHaveBeenCalledTimes(2);
  });

  it("asks again once the earlier read has settled", async () => {
    graphqlRequest.mockResolvedValue({ public: { page: { byType: { items: [] } } } });

    await listChildPages("/docs");
    await listChildPages("/docs");

    expect(graphqlRequest).toHaveBeenCalledTimes(2);
  });

  it("does not share a request between two sections", async () => {
    graphqlRequest.mockResolvedValue({ public: { page: { byType: { items: [] } } } });

    await Promise.all([listChildPages("/docs"), listChildPages("/blog")]);

    expect(graphqlRequest).toHaveBeenCalledTimes(2);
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
