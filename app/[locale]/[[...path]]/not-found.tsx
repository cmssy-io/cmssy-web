import { CmssyServerPage } from "@cmssy/react";
import { cmssy } from "@/cmssy/config";
import { blocks } from "@/cmssy/blocks";
import { getPageById } from "@/services/pages";
import { fetchSiteConfig, resolveSiteLocales } from "@/services/site";
import { CmssyLink } from "@/components/cmssy-locale";
import { NotFoundLocale } from "@/components/not-found-locale";
import { selectPageTitle } from "@/lib/page-title";

function DefaultNotFound() {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-2 p-8 text-center">
      <h1 className="text-3xl font-bold">404</h1>
      <CmssyLink href="/" className="underline">Cmssy</CmssyLink>
    </main>
  );
}

// Renders the workspace's configured 404 page (Settings -> 404 page). The 404
// path is itself a fallback, so any backend hiccup degrades to the built-in
// message rather than a 500.
export default async function NotFound() {
  const config = await fetchSiteConfig();
  const notFoundPageId = config?.notFoundPageId;
  if (!notFoundPageId) return <DefaultNotFound />;

  const page = await getPageById(notFoundPageId);
  if (!page || page.blocks.length === 0) return <DefaultNotFound />;

  const { defaultLocale, locales } = await resolveSiteLocales();

  if (!locales.length) return <DefaultNotFound />;
  const pages = Object.fromEntries(locales.map(locale => [
    locale,
    <CmssyServerPage
      key={locale}
      page={page}
      blocks={blocks}
      locale={locale}
      defaultLocale={defaultLocale}
      enabledLocales={locales}
      config={cmssy}
      appContext={{
        pageTitle: selectPageTitle(page.blocks, locale, defaultLocale, locales),
      }}
    />,
  ]));
  return <main><NotFoundLocale pages={pages} fallback={defaultLocale} /></main>;
}
