import { RootDocument } from "@/components/root-document";
import { documentLang } from "@/lib/locale-route";
import { resolveSiteLocales } from "@/services/site";

/**
 * The public site's root layout: the document itself.
 *
 * It sits on the `[locale]` segment so `<html lang>` is right in the server
 * HTML - crawlers read the language from there, and a Polish page used to
 * ship `lang="en"` until hydration. The segment is internal: proxy.ts maps
 * an unprefixed address onto the default locale (see lib/locale-route.ts).
 *
 * It must not move down into `[[...path]]`: a layout inside a dynamic segment
 * remounts whenever that segment's params change. React then re-acquires
 * `<html>` and `<head>` as singletons and re-inserts their children, which
 * took the stylesheet links out of the document for about a second: the site
 * flashed unstyled white on every click. `[locale]` changes only when the
 * language does.
 *
 * Everything else that depends on the path - the locale provider, the header
 * and footer, the draft banner - lives in the nested layout, which may remount
 * as much as it likes.
 */
export default async function LocaleRootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const [{ locale }, siteLocales] = await Promise.all([
    params,
    resolveSiteLocales(),
  ]);

  return (
    <RootDocument
      lang={documentLang(locale, siteLocales)}
      locales={siteLocales.locales}
    >
      {children}
    </RootDocument>
  );
}
