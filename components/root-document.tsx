import "@/styles/main.css";
import localFont from "next/font/local";
import { MotionProvider } from "@/components/motion/provider";
import { ThemeProvider } from "@/components/theme";
import { themeInitScript } from "@/lib/theme-script";
import { consentModeInitScript } from "@/lib/consent";
import { Analytics } from "@vercel/analytics/next";

/**
 * The document: `<html>`, the fonts, the theme, the motion features. Rendered
 * by the two root layouts - the public site's (app/[locale]/layout.tsx) and
 * the editor's (app/cmssy-edit/layout.tsx).
 */

/*
 * Self-hosted (app/fonts), not next/font/google: the Google variant downloads
 * the fonts at build time, and a failed download fails the whole production
 * build (it did, on a transient network error). The files are the official
 * google/fonts sources subset to Google's own latin + latin-ext ranges (Polish
 * needs latin-ext), variable axes pinned to wght 400-700 and wdth 100. Licence:
 * SIL OFL 1.1, app/fonts/OFL-*.txt.
 */
const spaceGrotesk = localFont({
  src: "../app/fonts/SpaceGrotesk-Variable.woff2",
  weight: "400 700",
  variable: "--font-space-grotesk",
  display: "swap",
});

const plexSans = localFont({
  src: "../app/fonts/IBMPlexSans-Variable.woff2",
  weight: "400 700",
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = localFont({
  src: [
    { path: "../app/fonts/IBMPlexMono-Regular.woff2", weight: "400", style: "normal" },
    { path: "../app/fonts/IBMPlexMono-Medium.woff2", weight: "500", style: "normal" },
    { path: "../app/fonts/IBMPlexMono-SemiBold.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-plex-mono",
  display: "swap",
});

export function RootDocument({
  lang,
  locales,
  children,
}: {
  /** `<html lang>` as server-rendered; undefined leaves it out. */
  lang: string | undefined;
  /** The workspace languages, for the pre-paint script (see theme-script). */
  locales: string[];
  children: React.ReactNode;
}) {
  return (
    <html
      lang={lang}
      className={`${spaceGrotesk.variable} ${plexSans.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: themeInitScript(locales) }}
        />
        <script
          dangerouslySetInnerHTML={{ __html: consentModeInitScript() }}
        />
      </head>
      <body>
        <ThemeProvider>
          <MotionProvider>{children}</MotionProvider>
        </ThemeProvider>
        {/*
         * Vercel Web Analytics: cookieless, so it counts every visitor, not only
         * those who accept the consent banner like PostHog does. Here in the
         * root layout because it never remounts.
         */}
        <Analytics />
      </body>
    </html>
  );
}
