import type { MetadataRoute } from "next";
import { localizedPath } from "@/lib/locale-path";
import { siteUrl } from "@/lib/site-url";
import { listPublicPages } from "@/services/pages";
import { fetchSiteConfig, resolveSiteLocales } from "@/services/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ defaultLocale, locales }, pages, siteConfig] = await Promise.all([
    resolveSiteLocales(),
    listPublicPages(),
    fetchSiteConfig(),
  ]);

  // The 404 page is published like any other, so it reaches this list. Listing
  // it invites crawlers to index an error; the workspace already says which one
  // it is.
  const notFoundPageId = siteConfig?.notFoundPageId ?? null;

  const base = siteUrl();
  const variants = locales.length ? locales : [defaultLocale];

  return pages
    .filter((page) => page.publishedAt && page.id !== notFoundPageId)
    .flatMap((page) => {
      const lastModified = page.updatedAt ?? page.publishedAt;
      const languages = Object.fromEntries(
        variants.map((locale) => [
          locale,
          `${base}${localizedPath(page.slug, locale, defaultLocale)}`,
        ]),
      );

      // Every translation needs its own loc and the same set of alternates.
      return Object.values(languages).map((url) => ({
        url,
        ...(lastModified ? { lastModified: new Date(lastModified) } : {}),
        ...(variants.length > 1 ? { alternates: { languages } } : {}),
      }));
    });
}
