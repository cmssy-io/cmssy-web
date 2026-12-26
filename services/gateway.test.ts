import { afterEach, describe, expect, it, vi } from "vitest";

import { loadPosts } from "@/blocks/blog-posts/load-posts";
import { submitForm } from "./forms";
import { getPageById, getPageId, readChildPages, readPageTree } from "./pages";
import { fetchSiteConfig, resolveSiteLocales } from "./site";

vi.mock("@/cmssy/config", () => ({
  cmssy: {
    devToken: "cs_dev",
    org: "studio",
    workspaceSlug: "docs",
    apiUrl: "https://local.test/graphql",
  },
}));

vi.mock("next/cache", () => ({ unstable_cache: (fn: () => unknown) => fn }));

function mockDelivery(...responses: unknown[]) {
  const fetch = vi.fn();
  for (const data of responses) fetch.mockResolvedValueOnce(Response.json({ data: { public: data } }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const children = {
  parentSlug: "/docs",
  limit: 50,
  includeDrafts: false,
  sortBy: "order_asc",
};

function deliveryVariables(fetch: ReturnType<typeof mockDelivery>) {
  return fetch.mock.calls.map(([, init]) => {
    const { query, variables } = JSON.parse(init.body);
    expect(query).not.toContain("PublicSiteConfig");
    expect(new Headers(init.headers).has("x-workspace-id")).toBe(false);
    return variables;
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("workspace delivery", () => {
  it("submits a form once, without an extra settings request", async () => {
    const fetch = mockDelivery({
      form: { submit: { success: true, message: "Thanks", submissionId: "s1" } },
    });
    expect(await submitForm("contact", { email: "hello@example.org" })).toEqual({
      success: true, message: "Thanks",
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://local.test/public/studio/docs/graphql");
    expect(init.cache).toBe("no-store");
    expect(JSON.parse(init.body).variables).toEqual({
      formId: "contact", input: { data: { email: "hello@example.org" } },
    });
  });

  it("reads multilingual site settings", async () => {
    const fetch = mockDelivery({ siteConfig: { siteName: { en: "Docs" } } });
    expect((await fetchSiteConfig())?.siteName).toEqual({ en: "Docs" });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetch.mock.calls[0][1].body).variables).toEqual({ workspaceSlug: "docs" });
  });

  it("reads raw multilingual navigation and posts without a settings lookup", async () => {
    const row = {
      id: "p1",
      slug: "/docs/intro",
      fullSlug: "/docs/intro",
      pageType: "doc",
      seoDescription: { en: "Intro", pl: "Wstęp" },
      displayName: { en: "Article", pl: "Artykuł" },
      customFields: [{ fieldKey: "tag", value: "news" }],
    };
    const list = { page: { byType: { items: [row], hasMore: true } } };
    const fetch = mockDelivery(
      { page: { byType: { items: [row], total: 1, hasMore: false, nextCursor: null } } },
      list,
    );

    expect(await readChildPages("/docs")).toMatchObject([
      {
        id: row.id,
        fullSlug: row.fullSlug,
        displayName: row.displayName,
        seoDescription: row.seoDescription,
        customFields: row.customFields,
      },
    ]);
    const options = {
      parentSlug: "/blog",
      pageType: "post",
      locale: "pl",
      limit: 9,
      offset: 9,
      customFieldSort: { fieldKey: "published", direction: "desc" as const },
    };
    expect(await loadPosts(options)).toEqual({ items: [row], hasMore: true });
    expect(deliveryVariables(fetch)).toEqual([children, options]);
  });

  it("reads 75 multilingual links in two cursor windows", async () => {
    const rows = Array.from({ length: 75 }, (_, i) => ({
      id: String(i),
      fullSlug: "/docs/" + i,
      displayName: { en: "Page " + i, pl: "Strona " + i },
      customFields: [],
    }));
    const first = { page: { byType: {
      items: rows.slice(0, 50), total: 75, hasMore: true, nextCursor: "opaque",
    } } };
    const last = { page: { byType: {
      items: rows.slice(50), total: 75, hasMore: false, nextCursor: null,
    } } };
    const fetch = mockDelivery(first, last, first, last);
    expect(await readChildPages("/docs", 75)).toMatchObject(rows);
    const second = { ...children, after: "opaque", limit: 25 };
    expect(deliveryVariables(fetch)).toEqual([children, second, children, second]);
  });

  it("batches sibling subtrees and restores the raw labels of every child", async () => {
    const row = (id: string) => ({
      id,
      fullSlug: "/docs/" + id,
      displayName: { en: "Page " + id, pl: "Strona " + id },
      customFields: [],
    });
    const result = (...ids: string[]) => ({
      items: ids.map(row),
      total: ids.length,
      hasMore: false,
      nextCursor: null,
    });
    const fetch = mockDelivery(
      { page: { byType: result("a", "b") } },
      { page: { byType: result("a/deep"), branch1: result() } },
      { page: { byType: result() } },
    );
    const tree = await readPageTree("/docs");
    expect(tree[0]?.children[0]?.page.displayName).toEqual({
      en: "Page a/deep",
      pl: "Strona a/deep",
    });
    expect(tree[1]?.children).toEqual([]);
    expect(deliveryVariables(fetch)).toEqual([
      children,
      { ...children, parentSlug: "/docs/a", parentSlug1: "/docs/b", include2: false, include3: false },
      { ...children, parentSlug: "/docs/a/deep" },
    ]);
  });

  it.each([
    ["repeated ID", { id: "a", fullSlug: "/docs/b" }, 2],
    ["repeated route", { id: "b", fullSlug: "/docs/a" }, 2],
    ["changed total", { id: "b", fullSlug: "/docs/b" }, 3],
  ])("rejects a partial navigation on %s", async (_reason, page, total) => {
    const fetch = mockDelivery(
      {
        page: {
          byType: {
            items: [{ id: "a", fullSlug: "/docs/a", customFields: [] }],
            total: 2,
            hasMore: true,
            nextCursor: "opaque",
          },
        },
      },
      {
        page: {
          byType: {
            items: [{ ...page, customFields: [] }],
            total,
            hasMore: false,
            nextCursor: null,
          },
        },
      },
    );
    await expect(readChildPages("/docs")).rejects.toMatchObject({
      code: "PAGINATION_ERROR",
    });
    expect(deliveryVariables(fetch)).toEqual([children, { ...children, after: "opaque" }]);
  });

  it("keeps unavailable languages unknown", async () => {
    mockDelivery({ siteConfig: null });
    expect(await resolveSiteLocales()).toEqual({ defaultLocale: "", locales: [] });
  });

  it("keeps the developer overlay out of shared published page reads", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.resetModules();
    try {
      const { getPageById } = await import("./pages");
      const page = {
        getById: {
          id: "published",
          publishedBlocks: [{ id: "live" }],
          blocks: [{ id: "draft" }],
          devPreviewApplied: true,
        },
      };
      const fetch = mockDelivery({ page });
      expect((await getPageById("published"))?.blocks[0]?.id).toBe("live");
      expect(deliveryVariables(fetch)).toEqual([{ workspaceSlug: "docs", pageId: "published" }]);
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });

  it("sends a preview secret only for the narrow ID lookup", async () => {
    const fetch = mockDelivery(
      { page: { get: { id: "draft" } } },
      { page: { getById: { id: "published", publishedBlocks: [{ id: "b1" }] } } },
    );
    expect(await getPageId("/blog", "preview")).toEqual({ id: "draft" });
    expect(await getPageById("published")).toMatchObject({ id: "published", blocks: [{ id: "b1" }] });
    const first = JSON.parse(fetch.mock.calls[0][1].body);
    expect(first.variables).toEqual({ workspaceSlug: "docs", slug: "/blog", previewSecret: "preview" });
    expect(first.query).not.toContain("publishedBlocks");
    expect(fetch.mock.calls[0][1].cache).toBe("no-store");
    expect(JSON.parse(fetch.mock.calls[1][1].body).variables).toEqual({
      workspaceSlug: "docs", pageId: "published",
    });
  });
});
