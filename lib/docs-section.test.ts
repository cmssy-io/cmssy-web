import { beforeEach, describe, expect, it, vi } from "vitest";

const listChildPages = vi.fn();
const readPageTree = vi.fn();

vi.mock("@/services/pages", () => ({
  readPageTree: (...args: unknown[]) => readPageTree(...args),
  readChildPages: (...args: unknown[]) => listChildPages(...args),
}));

vi.mock("@/services/gateway", () => ({
  degradeOutsideBuild: <T>(_error: unknown, fallback: T) => fallback,
}));

const { loadDocsSection } = await import("./docs-section");

function page(fullSlug: string, title: string) {
  return { id: fullSlug, fullSlug, displayName: { en: title }, customFields: [] };
}

const areas = [
  {
    page: page("/docs/start", "Start"),
    children: [{ page: page("/docs/start/install", "Install"), children: [] }],
  },
  {
    page: page("/docs/blocks", "Blocks"),
    children: [
      {
        page: page("/docs/blocks/fields", "Fields"),
        children: [
          {
            page: page("/docs/blocks/fields/text", "Text"),
            children: [
              { page: page("/docs/blocks/fields/text/value", "Value"), children: [] },
            ],
          },
        ],
      },
    ],
  },
];

beforeEach(() => {
  listChildPages
    .mockReset()
    .mockImplementation(async (slug: string) =>
      slug === "/" ? [page("/docs", "Docs")] : [],
    );
  readPageTree
    .mockReset()
    .mockImplementation(async (slug: string) => (slug === "/docs" ? areas : []));
});

describe("loadDocsSection", () => {
  it("degrades to no section instead of building and caching a partial tree when a read fails", async () => {
    readPageTree.mockRejectedValue(new Error("cmssy: request failed (429)"));

    await expect(loadDocsSection(["docs", "start"], "en", "en")).resolves.toBeNull();
  });

  it("builds one tab per area and walks every level for counts, search and the sidebar", async () => {
    const section = await loadDocsSection(["docs", "blocks", "fields"], "en", "en");
    expect(section?.areas.map((area) => [area.slug, area.pageCount])).toEqual([
      ["/docs/start", 1],
      ["/docs/blocks", 3],
    ]);
    expect(section?.area?.slug).toBe("/docs/blocks");
    expect(section?.current).toBe("/docs/blocks/fields");
    expect(section?.searchItems.map((item) => item.slug)).toContain(
      "/docs/blocks/fields/text/value",
    );
    expect(
      section?.nav.flatMap((group) => group.pages.map((item) => [item.slug, item.depth])),
    ).toEqual([
      ["/docs/blocks", 0],
      ["/docs/blocks/fields", 0],
      ["/docs/blocks/fields/text", 1],
      ["/docs/blocks/fields/text/value", 2],
    ]);
  });

  it("uses one tree for the area counts, sidebar and search", async () => {
    const section = await loadDocsSection(["docs"], "en", "en");
    expect(section?.areas[0]?.pageCount).toBe(1);
    expect(listChildPages).toHaveBeenCalledExactlyOnceWith("/");
    expect(readPageTree).toHaveBeenCalledExactlyOnceWith("/docs");
  });

  it("keeps editorial order when it flattens nested areas", async () => {
    const section = await loadDocsSection(["docs"], "en", "en");
    expect(section?.areas.map((area) => area.slug)).toEqual([
      "/docs/start",
      "/docs/blocks",
    ]);
    expect(section?.searchItems.map((item) => item.slug)).toEqual([
      "/docs/start",
      "/docs/start/install",
      "/docs/blocks",
      "/docs/blocks/fields",
      "/docs/blocks/fields/text",
      "/docs/blocks/fields/text/value",
    ]);
  });

  it("has no area and an empty sidebar on the docs root", async () => {
    const section = await loadDocsSection(["docs"], "en", "en");
    expect(section?.area).toBeNull();
    expect(section?.nav).toEqual([]);
  });

  it("returns null outside a known root", async () => {
    expect(await loadDocsSection(["blog"], "en", "en")).toBeNull();
    expect(readPageTree).not.toHaveBeenCalled();
  });
});
