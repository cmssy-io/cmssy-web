import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { CmssySiteConfig } from "@cmssy/core";
import { nextRetryMode } from "@cmssy/next";
import type { SiteLocales } from "@/lib/locale-path";
import { CONTENT_TAG } from "@/services/pages";
import { degradeOutsideBuild, delivery } from "@/services/gateway";

export type SiteConfig = CmssySiteConfig & {
  siteName: Record<string, unknown> | string | null;
};

/**
 * Site config is asked for by the layout, the metadata and the sitemap on the
 * same render, and it only changes when the workspace settings do - so it is
 * deduped per render and cached across them, under the tag the publish webhook
 * clears (CMS-1052). A failed fetch is not cached: one bad request must not
 * pin the process to an unknown locale set.
 */
export const fetchSiteConfig = cache(async (): Promise<SiteConfig | null> => {
  try {
    return await unstable_cache(fetchSiteConfigUncached, ["cmssy-site-config"], {
      tags: [CONTENT_TAG],
      revalidate: 3600,
    })();
  } catch (error) {
    return degradeOutsideBuild<SiteConfig | null>(error, null, "site config");
  }
});

async function fetchSiteConfigUncached(): Promise<SiteConfig | null> {
  const config = await delivery.site.settings({ retry: nextRetryMode() });
  if (!config) return null;
  const { siteName } = config;
  return {
    ...config,
    siteName: typeof siteName === "string" || isTranslationMap(siteName) ? siteName : null,
  };
}

function isTranslationMap(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * The languages are the workspace's, never this repo's. When the config cannot
 * be read the answer is "unknown" - an empty set - not a guessed default: a
 * hardcoded "en" would silently serve an English-shaped site to every visitor
 * of a workspace whose default is something else.
 */
export async function resolveSiteLocales(): Promise<SiteLocales> {
  const config = await fetchSiteConfig();
  const defaultLocale = config?.defaultLanguage ?? "";
  const enabled = config?.enabledLanguages ?? [];
  return {
    defaultLocale,
    locales: enabled.length > 0 ? enabled : defaultLocale ? [defaultLocale] : [],
  };
}
