import { featureContext } from "@/blocks/features/example-copy";
import { draftMode } from "next/headers";
import { createCmssyPage, resolveCmssyLayout } from "@cmssy/next/server";
import { cmssy } from "@/cmssy/config";
import { blocks } from "@/cmssy/blocks";
import { EditableLayout } from "@/cmssy/editable-layout";
import {
  CONTENT_CACHE,
  listChildPages,
  pageUpdatedAt,
  publishedPaths,
} from "@/services/pages";
import { buildPageMetadata } from "@/services/seo";
import { DocsPrevNext } from "@/components/docs-prev-next";
import { DocsBreadcrumbs } from "@/components/docs-breadcrumbs";
import { DocsCodeBlocks, DocsFrame } from "@/components/docs-frame";
import { DocsPageActions } from "@/components/docs-page-actions";
import { isDocsPath } from "@/lib/docs-markdown";
import { docsBreadcrumbs, docsPrevNext } from "@/lib/docs-nav";
import { loadDocsSection } from "@/lib/docs-section";
import { customFieldText } from "@/lib/docs-ui";
import { regionHasBlocks } from "@/lib/layout-regions";
import { visitorPath } from "@/lib/locale-route";
import { selectPageTitle, type PageBlockLike } from "@/lib/page-title";
import { resolveSiteLocales } from "@/services/site";

export const revalidate = 3600;
export const dynamicParams = true;

// Published pages prerender in the default language, under its `[locale]`
// segment (proxy.ts puts unprefixed addresses there); the other languages are
// rendered on demand and cached like before.
export async function generateStaticParams() {
  const [{ defaultLocale }, paths] = await Promise.all([
    resolveSiteLocales(),
    publishedPaths(),
  ]);
  // No default language means no segment to prerender under; zero params would
  // serve every page uncached with a green build (see publishedPaths).
  if (!defaultLocale) {
    throw new Error("cmssy-web: the workspace has no default language");
  }
  return paths.map(({ path }) => ({ locale: defaultLocale, path }));
}

async function appContextFor(
  slug: string,
  pageBlocks: readonly PageBlockLike[],
  locale: string,
): Promise<Record<string, unknown>> {
  const parent = slug.slice(0, slug.lastIndexOf("/")) || "/";
  const [siblings, updatedAt, { defaultLocale, locales }] = await Promise.all([
    listChildPages(parent),
    pageUpdatedAt(slug),
    resolveSiteLocales(),
  ]);
  const page = siblings.find((entry) => entry.fullSlug === slug);
  const lastUpdated = customFieldText(page?.customFields, "lastUpdated");
  return {
    ...featureContext(pageBlocks, locales),
    ...(lastUpdated ? { lastUpdated } : {}),
    // For the BlogPosting JSON-LD dateModified (blog-post-hero).
    ...(updatedAt ? { updatedAt } : {}),
    // The one block whose title is the page's h1; null when none has a
    // title. Every block title renders through BlockHeading (lib/page-title).
    pageTitle: selectPageTitle(pageBlocks, locale, defaultLocale, locales),
  };
}

const renderPage = createCmssyPage(cmssy, blocks, {
  appContext: ({ page, locale }) =>
    appContextFor(page.slug ?? "/", page.blocks, locale),
  cache: CONTENT_CACHE,
});

type PageProps = {
  params: Promise<{ locale: string; path?: string[] }>;
};

/** The address the visitor typed, locale prefix included (lib/locale-route). */
async function pathFrom(params: PageProps["params"]): Promise<string[]> {
  const [{ locale, path }, locales] = await Promise.all([
    params,
    resolveSiteLocales(),
  ]);
  return visitorPath(locale, path, locales);
}

export async function generateMetadata({ params }: PageProps) {
  return buildPageMetadata(await pathFrom(params));
}

export default async function Page({ params }: PageProps) {
  const path = await pathFrom(params);
  const { isEnabled: draft } = await draftMode();

  const [content, sidebar] = await Promise.all([
    renderPage({ params: Promise.resolve({ path }) }),
    resolveCmssyLayout(cmssy, {
      region: "sidebar_left",
      blocks,
      path,
      editMode: false,
      preview: draft,
      editable: EditableLayout,
      cache: CONTENT_CACHE,
    }),
  ]);

  if (!regionHasBlocks(sidebar.groups, "sidebar_left")) {
    if (!isDocsPath(sidebar.page.slug)) return content;
    const labels = await loadDocsSection(
      sidebar.page.path,
      sidebar.locale,
      sidebar.defaultLocale,
    );
    return <DocsCodeBlocks section={labels}>{content}</DocsCodeBlocks>;
  }

  const section = await loadDocsSection(
    sidebar.page.path,
    sidebar.locale,
    sidebar.defaultLocale,
  );
  const trail = section
    ? docsBreadcrumbs(sidebar.page.slug, section.nav, section.root)
    : null;
  const around = section ? docsPrevNext(sidebar.page.slug, section.nav) : null;

  return (
    <DocsFrame section={section} sidebar={sidebar.element}>
      {trail ? (
        <DocsBreadcrumbs trail={trail}>
          {section &&
          isDocsPath(sidebar.page.slug) &&
          sidebar.locale === sidebar.defaultLocale ? (
            <DocsPageActions slug={sidebar.page.slug} ui={section.ui} />
          ) : null}
        </DocsBreadcrumbs>
      ) : null}
      {content}
      {section && around ? (
        <DocsPrevNext prev={around.prev} next={around.next} ui={section.ui} />
      ) : null}
    </DocsFrame>
  );
}
