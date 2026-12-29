import { beforeEach, describe, expect, it, vi } from "vitest";

const loadPosts = vi.fn();

vi.mock("./load-posts", () => ({ loadPosts }));
vi.mock("./src/BlogPosts", () => ({ default: () => null }));

const { blogPostsBlock } = await import("./block");

const runLoader = (
  parentPage: unknown,
  overrides: Record<string, unknown> = {},
  context: Record<string, unknown> = {},
) =>
  blogPostsBlock.loader?.({
    content: { parentPage, postsPerPage: "9", ...overrides },
    context,
  } as never);

describe("blog-posts loader", () => {
  beforeEach(() => {
    loadPosts.mockReset();
    loadPosts.mockResolvedValue({
      items: [{ slug: "/blog/one" }],
      hasMore: false,
    });
  });

  it("queries when a single page selector hands over a bare object", async () => {
    const data = await runLoader({
      slug: "/blog",
      displayName: { en: "Blog" },
    });

    expect(loadPosts).toHaveBeenCalledWith({
      parentSlug: "/blog",
      limit: 9,
      offset: 0,
    });
    expect(data).toEqual({ items: [{ slug: "/blog/one" }], hasMore: false });
  });

  it("queries when the selector hands over a list", async () => {
    await runLoader([{ slug: "/blog", displayName: { en: "Blog" } }]);

    expect(loadPosts).toHaveBeenCalledWith({
      parentSlug: "/blog",
      limit: 9,
      offset: 0,
    });
  });

  it("asks for media alt text in the language the page renders in", async () => {
    await runLoader(
      "/blog",
      {},
      { locale: { current: "pl", default: "en", enabled: ["en", "pl"] } },
    );

    expect(loadPosts).toHaveBeenCalledWith({
      parentSlug: "/blog",
      limit: 9,
      offset: 0,
      locale: "pl",
    });
  });

  it("does not query when no parent page is picked", async () => {
    expect(await runLoader(undefined)).toBeNull();
    expect(loadPosts).not.toHaveBeenCalled();
  });

  it("takes the page count from the block, falling back to nine", async () => {
    await runLoader("/blog", { postsPerPage: "3" });
    expect(loadPosts).toHaveBeenCalledWith({
      parentSlug: "/blog",
      limit: 3,
      offset: 0,
    });

    loadPosts.mockClear();
    await runLoader("/blog", { postsPerPage: "not a number" });
    expect(loadPosts).toHaveBeenCalledWith({
      parentSlug: "/blog",
      limit: 9,
      offset: 0,
    });
  });

  it("passes the configured custom-field sort to the delivery read", async () => {
    await runLoader(
      { slug: "/blog" },
      { sortPageType: "post", sortField: "publish_date" },
    );

    expect(loadPosts).toHaveBeenCalledWith({
      parentSlug: "/blog",
      limit: 9,
      offset: 0,
      pageType: "post",
      customFieldSort: { fieldKey: "publish_date", direction: "desc" },
    });
  });
});

it("loads beyond the first visible page for editorial picks and topic filters", async () => {
  await runLoader("/blog", { journal: true, postsPerPage: "9" });
  expect(loadPosts).toHaveBeenLastCalledWith({
    parentSlug: "/blog", limit: 50, offset: 0,
  });
});

it("continues a journal past the first 50 posts using the returned count as the offset", async () => {
  const first = Array.from({ length: 50 }, (_, i) => ({ id: String(i) }));
  const last = { id: "50" };
  loadPosts.mockResolvedValueOnce({ items: first, total: 51, hasMore: true })
    .mockResolvedValueOnce({ items: [last], total: 51, hasMore: false });
  const result = await runLoader("/blog", { journal: true });
  expect(result).toEqual({ items: [...first, last], hasMore: false });
  expect(loadPosts).toHaveBeenLastCalledWith({ parentSlug: "/blog", limit: 50, offset: 50 });
});

it("does not loop or duplicate posts if the journal shifts between reads", async () => {
  const item = { id: "one" };
  loadPosts.mockResolvedValue({ items: [item], total: 5, hasMore: true });
  loadPosts.mockClear();
  const result = await runLoader("/blog", { journal: true });
  expect(loadPosts).toHaveBeenCalledTimes(4);
  expect(result).toEqual({ items: [item], total: 5, hasMore: true });
});

it("restarts the journal once when a new post moves the second page", async () => {
  const posts = Array.from({ length: 101 }, (_, i) => ({ id: String(i) }));
  loadPosts.mockReset();
  loadPosts.mockResolvedValueOnce({ items: posts.slice(1, 51), total: 100, hasMore: true })
    .mockResolvedValueOnce({ items: posts.slice(50, 100), total: 101, hasMore: true })
    .mockResolvedValueOnce({ items: posts.slice(0, 50), total: 101, hasMore: true })
    .mockResolvedValueOnce({ items: posts.slice(50, 100), total: 101, hasMore: true })
    .mockResolvedValueOnce({ items: posts.slice(100), total: 101, hasMore: false });
  expect(await runLoader("/blog", { journal: true })).toEqual({ items: posts, hasMore: false });
  expect(loadPosts.mock.calls.map(([vars]) => vars.offset)).toEqual([0, 50, 0, 50, 100]);
});
