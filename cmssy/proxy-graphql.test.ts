import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { print } from "graphql";
import { PublicPagesByTypeDocument } from "@/graphql/generated/graphql";

const graphqlRequest = vi.hoisted(() => vi.fn());

vi.mock("@cmssy/core", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  graphqlRequest,
}));
vi.mock("@/cmssy/config", () => ({ cmssy: { apiToken: "cs_site" } }));

import { proxyGraphql } from "./proxy-graphql";

const BLOG_QUERY = print(PublicPagesByTypeDocument);

function post(body: unknown, headers: Record<string, string> = {}) {
  return proxyGraphql(
    new NextRequest("https://cmssy.test/api/graphql", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  graphqlRequest.mockReset().mockResolvedValue({ public: {} });
});

describe("the browser GraphQL proxy (CMS-2342)", () => {
  it("serves the blog-post list the site's own block sends", async () => {
    const response = await post({ query: BLOG_QUERY, variables: { limit: 6 } });

    expect(response.status).toBe(200);
    expect(graphqlRequest).toHaveBeenCalledWith(
      expect.anything(),
      BLOG_QUERY,
      { limit: 6 },
      expect.objectContaining({ public: true }),
      "browser-proxy",
    );
  });

  it.each([
    ["another delivery query", "query { public { siteConfig { siteName } } }"],
    ["a mutation", "mutation { cart { create { id } } }"],
    ["the blog query with a field added", BLOG_QUERY.replace("{", "{ __typename ")],
  ])("refuses %s without calling cmssy", async (_label, query) => {
    const response = await post({ query });

    expect(response.status).toBe(400);
    expect(graphqlRequest).not.toHaveBeenCalled();
  });

  it("forwards the visitor's address, so cmssy's per-visitor limits count the visitor", async () => {
    await post(
      { query: BLOG_QUERY },
      { "x-forwarded-for": "203.0.113.7, 10.0.0.1" },
    );

    expect(graphqlRequest.mock.calls[0]?.[3]).toMatchObject({
      headers: { "x-cmssy-client-ip": "203.0.113.7" },
    });
  });

  it("falls back to x-real-ip", async () => {
    await post({ query: BLOG_QUERY }, { "x-real-ip": "198.51.100.4" });

    expect(graphqlRequest.mock.calls[0]?.[3]).toMatchObject({
      headers: { "x-cmssy-client-ip": "198.51.100.4" },
    });
  });

  it("sends no address header when it knows none", async () => {
    await post({ query: BLOG_QUERY });

    expect(graphqlRequest.mock.calls[0]?.[3]?.headers).toBeUndefined();
  });
});
