import { RootDocument } from "@/components/root-document";
import { resolveSiteLocales } from "@/services/site";

/**
 * The editor route's root layout: the same document as the public site, so
 * the framed page renders with the same fonts, theme and providers.
 *
 * This layout sits above the editor's catch-all and cannot see the path, so it
 * renders the workspace default; the pre-paint script and LocaleSync correct
 * `<html lang>` from the URL. The editor is never indexed, so the server value
 * does not matter here the way it does on the public route.
 */
export default async function EditRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { defaultLocale, locales } = await resolveSiteLocales();
  return (
    <RootDocument lang={defaultLocale || undefined} locales={locales}>
      {children}
    </RootDocument>
  );
}
