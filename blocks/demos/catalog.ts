import { createCmssyClient, mediaUrl, mediaUrls } from "@cmssy/core";

const query = `query StorefrontDemo($workspaceId:String!, $filter:JSON, $locale:String) {
 public { model { records(workspaceId:$workspaceId,modelSlug:"product",filter:$filter,locale:$locale,limit:1){
 items {data priceTiers { minQty price } available}
 } } }
}`;

export type ProductRecord = {
  data: { sku?: string; title?: string; price?: number; image?: Parameters<typeof mediaUrl>[0]; gallery?: Parameters<typeof mediaUrls>[0] };
  priceTiers: { minQty: number; price: number }[];
  available: number | null;
};

export function readProduct(item?: ProductRecord) {
  if (!item?.data?.sku || !item.data.title || typeof item.data.price !== "number" || item.data.price < 0) return null;
  const { sku, title, image, gallery } = item.data;
  // The product model uses major units. Commerce tiers use minor units.
  const tiers = [{ count: 1, price: Math.round(item.data.price * 100) },
    ...item.priceTiers.filter(t => t.minQty > 1 && t.price >= 0)
      .map(t => ({ count: t.minQty, price: t.price }))].sort((a,b) => a.count - b.count);
  const photos = [...new Set([mediaUrl(image), ...mediaUrls(gallery)].filter((src): src is string => !!src))];
  return { sku, title, tiers, photos, available: item.available };
}

export type DemoData = ReturnType<typeof readProduct>;

export async function loadDemo(slug: string, locale?: string): Promise<DemoData> {
  const client = createCmssyClient({ org: "cmssy", workspaceSlug: "cmssy-demo" });
  type Result = { public: { model: { records: { items: ProductRecord[] } } } };
  try {
    const result = await client.queryScoped<Result>(query, { filter: { slug }, locale },
      { retry: false, signal: AbortSignal.timeout(3000) });
    return readProduct(result.public.model.records.items[0]);
  } catch (error) {
    console.warn("Demo catalog unavailable", error instanceof Error ? error.name : "GraphQL");
    return null;
  }
}
