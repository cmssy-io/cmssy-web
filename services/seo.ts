import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { Metadata } from "next";
import { nextRetryMode } from "@cmssy/next";
import { cmssy } from "@/cmssy/config";
import {
  PublicPageCoverDocument,
  PublicPageMetaDocument,
} from "@/graphql/generated/graphql";
import {
  localizedPath,
  pickLocalized,
  splitLocaleFromPath,
} from "@/lib/locale-path";
import { degradeOutsideBuild, delivery } from "@/services/gateway";
import { isDocsPath, markdownHref } from "@/lib/docs-markdown/html";
import { siteUrl } from "@/lib/site-url";
import { coverAlt, coverUrl, heroCoverAlt, ogImageAlt } from "@/lib/cover-url";
import { CONTENT_TAG } from "@/services/pages";
import { fetchSiteConfig, resolveSiteLocales } from "@/services/site";

/**
 * Both reads are cached across renders under the content tag, like the rest of
 * the delivery reads: uncached, they are two requests per page at build, and
 * the limit is per IP. A failure is thrown inside the cache so it is not stored
 * for the hour; it degrades to "no meta" outside it, and fails `next build`.
 */
function cachedPageRead<T>(
  key: string,
  read: (slug: string) => Promise<T>,
): (slug: string) => Promise<T | null> {
  return cache(async (slug: string) => {
    try {
      return await unstable_cache(() => read(slug), [key, slug], {
        tags: [CONTENT_TAG],
        revalidate: 3600,
      })();
    } catch (error) {
      return degradeOutsideBuild<T | null>(error, null, `${key} of ${slug}`);
    }
  });
}

const fetchPageMeta = cachedPageRead("cmssy-page-meta", (slug) =>
  delivery.graphql.query(
    PublicPageMetaDocument,
    { workspaceSlug: cmssy.workspaceSlug, slug },
    { retry: nextRetryMode() },
  ),
);

const fetchPageCover = cachedPageRead("cmssy-page-cover", (slug) =>
  delivery.graphql.query(
    PublicPageCoverDocument,
    { workspaceSlug: cmssy.workspaceSlug, slug },
    { retry: nextRetryMode() },
  ),
);

export async function buildPageMetadata(path?: string[]): Promise<Metadata> {
  const [config, { defaultLocale, locales }] = await Promise.all([
    fetchSiteConfig(),
    resolveSiteLocales(),
  ]);
  const { locale, path: strippedPath } = splitLocaleFromPath(path, {
    defaultLocale,
    locales,
  });
  const slug = "/" + (strippedPath ?? []).join("/");

  const [data, coverData] = await Promise.all([
    fetchPageMeta(slug),
    fetchPageCover(slug),
  ]);
  const meta = data?.public.page.get ?? null;

  const siteName =
    pickLocalized(config?.siteName, locale, defaultLocale) ||
    config?.branding?.brandName ||
    undefined;
  const title =
    pickLocalized(meta?.seoTitle, locale, defaultLocale) ||
    pickLocalized(meta?.displayName, locale, defaultLocale) ||
    siteName;
  const description =
    pickLocalized(meta?.seoDescription, locale, defaultLocale) || undefined;
  const keywords =
    meta?.seoKeywords && meta.seoKeywords.length > 0
      ? meta.seoKeywords
      : undefined;
  // A post shares with its own cover; every other page with the site default.
  const coverPage = coverData?.public.page.get;
  const coverFields = coverPage?.customFields;
  const cover = coverUrl(coverFields);
  const image = cover ?? config?.branding?.ogImageUrl ?? undefined;
  // og:image:alt in the reader's language (lib/cover-url.ts ogImageAlt).
  const imageAlt = ogImageAlt({
    cover,
    heroAlt: heroCoverAlt(
      coverPage?.publishedBlocks,
      locale,
      defaultLocale,
      cover,
    ),
    coverFieldAlt: coverAlt(coverFields),
    title,
  });

  const canonical = `${siteUrl()}${localizedPath(slug, locale, defaultLocale)}`;
  const languages =
    locales.length > 1
      ? {
          ...Object.fromEntries(
            locales.map((l) => [
              l,
              `${siteUrl()}${localizedPath(slug, l, defaultLocale)}`,
            ]),
          ),
          "x-default": `${siteUrl()}${localizedPath(slug, defaultLocale, defaultLocale)}`,
        }
      : undefined;

  const base = siteUrl();
  const markdownTwin =
    isDocsPath(slug) && locale === defaultLocale
      ? { "text/markdown": markdownHref(slug, base) }
      : undefined;

  return {
    // Relative URLs stay relative when the origin is unknown, instead of
    // resolving against a domain that is not ours.
    ...(base ? { metadataBase: new URL(base) } : {}),
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    ...(keywords ? { keywords } : {}),
    alternates: {
      canonical,
      ...(languages ? { languages } : {}),
      ...(markdownTwin ? { types: markdownTwin } : {}),
    },
    openGraph: {
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
      url: canonical,
      ...(siteName ? { siteName } : {}),
      type: "website",
      locale,
      ...(image
        ? { images: [{ url: image, ...(imageAlt ? { alt: imageAlt } : {}) }] }
        : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
      ...(image
        ? { images: [{ url: image, ...(imageAlt ? { alt: imageAlt } : {}) }] }
        : {}),
    },
  };
}
