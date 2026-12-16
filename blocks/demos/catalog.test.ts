import { describe, expect, it } from "vitest";
import { readProduct } from "./catalog";

describe("demo storefront product", () => {
  const product = {
    data: { sku: "SKU", title: "Test", price: 19.99, image: "https://assets.cmssy.io/test.png", gallery: ["https://assets.cmssy.io/test.png"] },
    priceTiers: [{ minQty: 50, price: 1200 }, { minQty: 10, price: 1300 }],
    available: 0,
  };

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
