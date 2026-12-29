import { createClient, mediaUrl, mediaUrls, type CmssyProduct } from "@cmssy/core";
import { toString as textContent } from "hast-util-to-string";
import rehypeParse from "rehype-parse";
import { unified } from "unified";

type ProductData = {
  slug?: string;
  sku?: string;
  title?: string;
  description?: string;
  price?: number;
  image?: Parameters<typeof mediaUrl>[0];
  gallery?: Parameters<typeof mediaUrls>[0];
};

export type ProductRecord = Pick<CmssyProduct<ProductData>, "data" | "priceTiers" | "available">;

export function readProduct(item?: ProductRecord) {
  if (!item?.data?.sku || !item.data.title || typeof item.data.price !== "number" || item.data.price < 0) return null;
  const { sku, title, image, gallery } = item.data;
  // The product model uses major units. Commerce tiers use minor units.
  const tiers = [{ count: 1, price: Math.round(item.data.price * 100) },
    ...item.priceTiers.filter(t => t.minQty > 1 && t.price >= 0)
      .map(t => ({ count: t.minQty, price: t.price }))].sort((a,b) => a.count - b.count);
  const photos = [...new Set([mediaUrl(image), ...mediaUrls(gallery)].filter((src): src is string => !!src))];
  const html = typeof item.data.description === "string" ? item.data.description : "";
  const description = unified().use(rehypeParse, { fragment: true }).parse(html)
    .children.map(textContent).join(" ").replace(/\s+/g, " ").trim();
  return { sku, title, description, tiers, photos, available: item.available };
}

export type DemoData = ReturnType<typeof readProduct>;

export async function loadDemo(slug: string, locale?: string): Promise<DemoData> {
  const demo = createClient<{ product: ProductData }>({
    org: "cmssy",
    workspaceSlug: "cmssy-demo",
  });
  try {
    const products = await demo.commerce.products.list({
      modelSlug: "product",
      filter: { slug },
      locale,
      limit: 1,
      retry: false,
      timeout: 3000,
    });
    return readProduct(products.items[0]);
  } catch (error) {
    console.warn("Demo catalog unavailable", error instanceof Error ? error.name : "GraphQL");
    return null;
  }
}
