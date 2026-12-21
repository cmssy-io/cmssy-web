import { afterEach, describe, expect, it, vi } from "vitest";

import { loadPosts } from "@/blocks/blog-posts/load-posts";
import { submitForm } from "./forms";
import { getPageById, getPageId, readChildPages } from "./pages";
import { fetchSiteConfig, resolveSiteLocales } from "./site";

vi.mock("@/cmssy/config", () => ({
  cmssy: { org: "studio", workspaceSlug: "docs", apiUrl: "https://local.test/graphql" },
}));

vi.mock("next/cache", () => ({ unstable_cache: (fn: () => unknown) => fn }));

function mockDelivery(...responses: unknown[]) {
  const fetch = vi.fn();
  for (const data of responses) fetch.mockResolvedValueOnce(Response.json({ data: { public: data } }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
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

  it("uses the workspace from site settings for raw, multilingual navigation and posts", async () => {
    const row = {
      id: "p1",
      displayName: { en: "Article", pl: "Artykuł" },
      customFields: [{ fieldKey: "tag", value: "news" }],
    };
    const list = { page: { byType: { items: [row], hasMore: true } } };
    const fetch = mockDelivery(
      { siteConfig: { workspaceId: "ws", siteName: { en: "Docs" } } },
      { page: { byType: { items: [row], hasMore: false } } },
      list,
    );
    expect((await fetchSiteConfig())?.siteName).toEqual({ en: "Docs" });
    expect(await readChildPages("/docs")).toEqual([row]);
    const options = {
      parentSlug: "/blog", pageType: "post", locale: "pl", limit: 9, offset: 9,
      customFieldSort: { fieldKey: "published", direction: "desc" as const },
    };
    expect(await loadPosts(options)).toEqual({ items: [row], hasMore: true });
    expect(fetch).toHaveBeenCalledTimes(3);
    const variables = fetch.mock.calls.map(([, init]) => JSON.parse(init.body).variables);
    expect(variables[1]).toEqual({ workspaceId: "ws", parentSlug: "/docs", limit: 50, offset: 0, sortBy: "order_asc" });
    expect(variables[2]).toEqual({ workspaceId: "ws", ...options });
  });

  it("keeps unavailable languages unknown", async () => {
    mockDelivery({ siteConfig: null });
    expect(await resolveSiteLocales()).toEqual({ defaultLocale: "", locales: [] });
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
