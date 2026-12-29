// The three independently deployed examples are the only recipients of guest edits.
const storefronts = new Set([
  "https://cmssy-next-storefront.vercel.app",
  "https://cmssy-astro-demo.vercel.app",
  "https://cmssy-remix-demo.vercel.app",
]);

export function canPreview(url?: string): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return !parsed.username && !parsed.password && storefronts.has(parsed.origin) && parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export type Store = { title: string; url: string };
export type ProductCopy = { sku: string; title: string; description: string };

export function demoStores(apps: { title?: string; url?: string }[]): Store[] {
  const stores = new Map<string, Store>();
  for (const { title, url } of apps) {
    if (!title || !canPreview(url)) continue;
    const link = new URL(url);
    link.hash = "cmssy-demo";
    stores.set(link.origin, { title, url: link.href });
  }
  return [...stores.values()];
}
