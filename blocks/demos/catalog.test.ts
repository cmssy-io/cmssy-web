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
      .mockResolvedValueOnce(Response.json({ data: { public: {
        model: { records: { items: [product], total: 1, hasMore: false, nextCursor: null } },
      } } }));
    vi.stubGlobal("fetch", fetch);

    expect(await loadDemo("a-shirt", "pl")).toEqual(readProduct(product));
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toMatch(/\/public\/cmssy\/cmssy-demo\/graphql$/);
    expect(JSON.parse(init.body).query).not.toContain("PublicSiteConfig");
    expect(new Headers(init.headers).has("x-workspace-id")).toBe(false);
    expect(JSON.parse(init.body).variables).toEqual({
      modelSlug: "product", filter: { slug: "a-shirt" }, locale: "pl", limit: 1,
    });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("drops the demo after one failed attempt", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetch);
    expect(await loadDemo("missing")).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
    const { query, variables } = JSON.parse(fetch.mock.calls[0][1].body);
    expect(query).not.toContain("PublicSiteConfig");
    expect(variables).toEqual({ modelSlug: "product", filter: { slug: "missing" }, limit: 1 });
  });

  it("supplies plain localized copy to the public editor", () => {
    const data = { ...product.data, description: "<p>Pipe &amp; <strong>seal</strong></p><p>10 mm</p>" };
    expect(readProduct({ ...product, data })?.description).toBe("Pipe & seal 10 mm");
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
