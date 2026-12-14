import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CmssyGraphqlError, CmssyRequestError } from "@cmssy/core";
import { NEXT_BUILD_PHASE } from "@cmssy/next";

const queryScoped = vi.fn();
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

vi.mock("@cmssy/react", () => ({
  createCmssyClient: () => ({ queryScoped }),
}));

vi.mock("@cmssy/core", async (importActual) => ({
  ...(await importActual<typeof import("@cmssy/core")>()),
  fetchAllCmssyPageSummaries: (...args: unknown[]) => summaries(...args),
  graphqlRequest: (...args: unknown[]) => graphqlRequest(...args),
}));

const { listChildPages, getPageId, getPageById, listPublicPages, publishedPaths, pageUpdatedAt } = await import("./pages");

const throttled = new Error("cmssy: request failed (429)");

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  queryScoped.mockReset();
  graphqlRequest.mockReset();
  summaries.mockReset();
});

describe("listChildPages during next build (CMS-2268)", () => {
  it("fails the build when the read is throttled", async () => {
    vi.stubEnv("NEXT_PHASE", NEXT_BUILD_PHASE);
    queryScoped.mockRejectedValue(throttled);

    await expect(listChildPages("/docs")).rejects.toBe(throttled);
  });

  it("degrades to an empty nav and logs it at runtime", async () => {
    queryScoped.mockRejectedValue(throttled);

    await expect(listChildPages("/docs")).resolves.toEqual([]);
    expect(console.error).toHaveBeenCalledWith(
      "[cmssy-web] child pages of /docs could not be fetched",
      throttled,
    );
  });

  it("shares one request between concurrent reads of the same section", async () => {
    let release: (value: unknown) => void = () => {};
    queryScoped.mockReturnValue(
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
    expect(queryScoped).toHaveBeenCalledTimes(1);
  });

  it("lets a build wait out a throttled read instead of failing on the first 429", async () => {
    vi.stubEnv("NEXT_PHASE", NEXT_BUILD_PHASE);
    queryScoped.mockResolvedValue({ public: { page: { byType: { items: [] } } } });

    await listChildPages("/docs");

    expect(queryScoped.mock.calls[0]?.[2]).toEqual({ retry: "build" });
  });

  it("reads a visitor's nav in the interactive mode, never the build one", async () => {
    queryScoped.mockResolvedValue({ public: { page: { byType: { items: [] } } } });

    await listChildPages("/docs");

    expect(queryScoped.mock.calls[0]?.[2]).toEqual({ retry: "interactive" });
  });

  it("forgets a failed read, so the next one asks again", async () => {
    queryScoped
      .mockRejectedValueOnce(throttled)
      .mockResolvedValueOnce({
        public: { page: { byType: { items: [{ id: "a", fullSlug: "/docs/a" }] } } },
      });

    await expect(listChildPages("/docs")).resolves.toEqual([]);
    await expect(listChildPages("/docs")).resolves.toEqual([
      { id: "a", fullSlug: "/docs/a" },
    ]);
    expect(queryScoped).toHaveBeenCalledTimes(2);
  });

  it("does not share a request between two limits of one section", async () => {
    queryScoped.mockResolvedValue({ public: { page: { byType: { items: [] } } } });

    await Promise.all([listChildPages("/docs", 10), listChildPages("/docs", 20)]);

    expect(queryScoped).toHaveBeenCalledTimes(2);
  });

  it("asks again once the earlier read has settled", async () => {
    queryScoped.mockResolvedValue({ public: { page: { byType: { items: [] } } } });

    await listChildPages("/docs");
    await listChildPages("/docs");

    expect(queryScoped).toHaveBeenCalledTimes(2);
  });

  it("does not share a request between two sections", async () => {
    queryScoped.mockResolvedValue({ public: { page: { byType: { items: [] } } } });

    await Promise.all([listChildPages("/docs"), listChildPages("/blog")]);

    expect(queryScoped).toHaveBeenCalledTimes(2);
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
      expect.objectContaining({ retry: expect.anything() }),
    );
  });

  it("never serves an empty sitemap when a continuation fails", async () => {
    summaries.mockRejectedValue(throttled);
    await expect(listPublicPages()).rejects.toBe(throttled);
    expect(graphqlRequest).not.toHaveBeenCalled();
  });

  it("rejects a torn multi-window read even if the second list has the same size", async () => {
    const rows = Array.from({ length: 101 }, (_, i) => ({ id: String(i), slug: "/" + i, publishedAt: "2026-12-01" }));
    summaries.mockResolvedValueOnce(rows).mockResolvedValueOnce([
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
      .mockResolvedValueOnce(response([], null));
    summaries.mockImplementationOnce((config, options) =>
      core.fetchAllCmssyPageSummaries(config, { ...options, fetch }),
    );
    await expect(publishedPaths()).rejects.toThrow(/empty continuation/i);
    expect(fetch).toHaveBeenCalledTimes(2);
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
    summaries.mockResolvedValueOnce(rows).mockResolvedValueOnce(current);
    const paths = await publishedPaths();
    expect(paths).toHaveLength(101);
    expect(paths[0]).toEqual({ path: ["100"] });
  });

  it("rejects a renamed route even if no IDs change", async () => {
    const rows = Array.from({ length: 101 }, (_, i) => ({ id: String(i), slug: "/" + i }));
    summaries.mockResolvedValueOnce(rows).mockResolvedValueOnce([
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
  ])("reads legacy summaries only on an explicit unknown field response", async (error) => {
    const pages = [{ id: "p", slug: "/docs", publishedAt: "2026-12-01" }];
    summaries.mockRejectedValue(error);
    graphqlRequest.mockResolvedValue({ public: { page: { list: pages } } });
    expect(await listPublicPages()).toEqual(pages);
    expect(graphqlRequest).toHaveBeenCalledWith(
      expect.objectContaining({ org: "cmssy" }),
      expect.stringContaining("query PublicPages("),
      { workspaceSlug: "cmssy" },
      expect.objectContaining({ public: true }),
      expect.any(String),
    );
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
    graphqlRequest.mockRejectedValue(throttled);
    summaries.mockRejectedValue(throttled);

    await expect(read()).rejects.toBe(throttled);
  });

  it.each([
    ["getPageById", () => getPageById("p1"), null],
    ["pageUpdatedAt", () => pageUpdatedAt("/"), undefined],
  ])("%s degrades at runtime", async (_name, read, fallback) => {
    graphqlRequest.mockRejectedValue(throttled);
    summaries.mockRejectedValue(throttled);

    await expect(read()).resolves.toEqual(fallback);
  });
});
