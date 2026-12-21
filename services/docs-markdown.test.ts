import { beforeEach, describe, expect, it, vi } from "vitest";

const listChildPages = vi.fn();
const readPageTree = vi.fn();
const readDocsPage = vi.fn();

vi.mock("next/cache", () => ({
  unstable_cache: (fn: () => unknown) => fn,
}));

vi.mock("@/services/pages", () => ({
  CONTENT_TAG: "cmssy-content",
  readPageTree,
  readChildPages: (...args: unknown[]) => listChildPages(...args),
  readDocsPage: (...args: unknown[]) => readDocsPage(...args),
  getPageById: vi.fn(),
}));

vi.mock("@/services/site", () => ({
  fetchSiteConfig: async () => ({ notFoundPageId: "error", siteName: "Docs" }),
  resolveSiteLocales: async () => ({ defaultLocale: "en", locales: ["en"] }),
}));

vi.mock("@/lib/site-url", () => ({ siteUrl: () => "https://www.cmssy.com" }));

vi.mock("@/cmssy/blocks", () => ({ blocks: [] }));

const { loadDocsMarkdown } = await import("./docs-markdown");

beforeEach(() => {
  listChildPages.mockReset();
  readPageTree.mockReset();
  readDocsPage.mockReset();
});

describe("loadDocsMarkdown", () => {
  it("takes the title and description from the page, not the cached listing", async () => {
    listChildPages.mockResolvedValue([
      {
        id: "p1",
        fullSlug: "/docs/api/cli",
        displayName: { en: "Old CLI" },
        seoDescription: { en: "Old description." },
      },
    ]);
    readDocsPage.mockResolvedValue({
      id: "p1",
      blocks: [],
      displayName: { en: "CLI" },
      seoDescription: { en: "New description." },
    });

    const markdown = await loadDocsMarkdown("/docs/api/cli");

    expect(listChildPages).toHaveBeenCalledWith("/docs/api");
    expect(readDocsPage).toHaveBeenCalledWith("p1");
    expect(markdown).toContain('title: "CLI"');
    expect(markdown).toContain('description: "New description."');
    expect(markdown).not.toContain("Old");
  });

  it("answers null when the page cannot be loaded", async () => {
    listChildPages.mockResolvedValue([{ id: "p1", fullSlug: "/docs/api/cli" }]);
    readDocsPage.mockResolvedValue(null);

    expect(await loadDocsMarkdown("/docs/api/cli")).toBeNull();
  });

  it("fails instead of answering null when the CMS read fails", async () => {
    listChildPages.mockResolvedValue([{ id: "p1", fullSlug: "/docs/api/cli" }]);
    readDocsPage.mockRejectedValue(new Error("502"));

    await expect(loadDocsMarkdown("/docs/api/cli")).rejects.toThrow("502");
  });
});

describe("llms.txt", () => {
  it("uses one bounded tree and excludes the error page and its descendants", async () => {
    const { GET } = await import("@/app/llms.txt/route");
    const page = (fullSlug: string, id: string) => ({
      fullSlug,
      id,
      displayName: { en: id },
    });
    readPageTree.mockResolvedValue([
      {
        page: page("/docs", "Docs"),
        children: [
          {
            page: page("/docs/start", "Start"),
            children: [{ page: page("/docs/start/install", "Install"), children: [] }],
          },
          {
            page: page("/docs/error", "error"),
            children: [{ page: page("/docs/error/child", "Child"), children: [] }],
          },
        ],
      },
      { page: page("/about", "About"), children: [] },
    ]);
    listChildPages.mockResolvedValue([]);

    const text = await (await GET()).text();
    expect(readPageTree).toHaveBeenCalledExactlyOnceWith("/", 3);
    expect(listChildPages).not.toHaveBeenCalled();
    expect(text.match(/^- \[[^\]]+\]/gm)).toEqual([
      "- [Docs]",
      "- [Start]",
      "- [Install]",
      "- [About]",
    ]);
    expect(text).toContain("/docs/start/install.md)");
    expect(text).not.toContain("/docs/error");
  });
});
