import { print } from "graphql";
import { createElement, useEffect } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { PublicPagesByTypeDocument } from "@/graphql/generated/graphql";
import { useBlogPosts } from "./useBlogPosts";

vi.mock("react", { spy: true });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("loads more journal posts from the browser proxy without a workspace ID", () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({
    data: { public: { page: { byType: { items: [], hasMore: false } } } },
  }));
  vi.stubGlobal("fetch", fetch);

  const post = {
    id: "p1",
    slug: "/first",
    fullSlug: "/blog/first",
    publishedAt: null,
    displayName: {},
    seoTitle: null,
    seoDescription: null,
    pageType: "post",
    customFields: [],
  };

  function Journal() {
    useBlogPosts(
      { journal: true, parentPage: { slug: "/blog", displayName: { en: "Blog" } }, postsPerPage: "3" },
      undefined,
      { items: [post], hasMore: true },
    );
    return null;
  }

  renderToStaticMarkup(createElement(Journal));
  for (const [effect] of vi.mocked(useEffect).mock.calls) effect()?.();

  expect(fetch).toHaveBeenCalledTimes(1);
  const [url, init] = fetch.mock.calls[0];
  expect(url).toBe("/api/graphql");
  expect(JSON.parse(init.body).query).not.toContain("$workspaceId");
  expect(JSON.parse(init.body)).toEqual({
    query: print(PublicPagesByTypeDocument),
    variables: { parentSlug: "/blog", limit: 3, offset: 1 },
  });
});
