import { afterEach, describe, expect, it, vi } from "vitest";
import { loadDemo, readProduct } from "./catalog";

describe("demo storefront product", () => {
  const product = {
    data: { sku: "SKU", title: "Test", price: 19.99, image: "https://assets.cmssy.io/test.png", gallery: ["https://assets.cmssy.io/test.png"] },
    priceTiers: [{ minQty: 50, price: 1200 }, { minQty: 10, price: 1300 }],
    available: 0,
  };

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("requests one localized SKU from the separate demo workspace", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ data: { public: { siteConfig: { workspaceId: "demo" } } } }))
      .mockResolvedValueOnce(Response.json({ data: { public: {
        model: { records: { items: [product], total: 1, hasMore: false, nextCursor: null } },
      } } }));
    vi.stubGlobal("fetch", fetch);

    expect(await loadDemo("a-shirt", "pl")).toEqual(readProduct(product));
    const [url, init] = fetch.mock.calls[1];
    expect(url).toMatch(/\/public\/cmssy\/cmssy-demo\/graphql$/);
    expect(JSON.parse(init.body).variables).toMatchObject({
      workspaceId: "demo", modelSlug: "product", filter: { slug: "a-shirt" }, locale: "pl", limit: 1,
    });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("drops the demo after one failed attempt", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetch);
    expect(await loadDemo("missing")).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("uses cents throughout and orders volume prices", () => {
    const item = readProduct(product);
    expect(item?.tiers).toEqual([{count:1,price:1999},{count:10,price:1300},{count:50,price:1200}]);
    expect(item?.available).toBe(0);
    expect(item?.photos).toHaveLength(1);
  });

  it("falls back when the product or its base price is missing", () => {
    expect(readProduct()).toBeNull();
    expect(readProduct({ ...product, data: { ...product.data, price: undefined } })).toBeNull();
  });
});
