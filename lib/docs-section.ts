import type { DocsSearchItem } from "@/components/docs-search";
import {
  areaForSlug,
  buildDocsNav,
  flattenTree,
  labelForPage,
  pickLocalizedValue,
  type DocsArea,
  type DocsNavSection,
} from "@/lib/docs-nav";
import { docsUiFrom, type DocsUi } from "@/lib/docs-ui";
import { degradeOutsideBuild } from "@/services/gateway";
import {
  readChildPages,
  readPageTree,
  type ChildPage,
  type ChildTreeNode,
} from "@/services/pages";

export type DocsSection = {
  root: { slug: string; label: string };
  areas: DocsArea[];
  area: DocsArea | null;
  current: string;
  nav: DocsNavSection[];
  searchItems: DocsSearchItem[];
  ui: DocsUi;
};

export type DocsTreeNode = ChildTreeNode;

export async function buildDocsTree(
  rootSlug: string,
): Promise<{ root: ChildPage; areas: DocsTreeNode[] } | null> {
  const topLevel = await readChildPages("/");
  const root = topLevel.find((page) => page.fullSlug === rootSlug);
  if (!root) return null;
  return { root, areas: await readPageTree(rootSlug) };
}

export async function loadDocsSection(
  segments: string[],
  locale: string,
  defaultLocale: string,
): Promise<DocsSection | null> {
  const rootSlug = segments[0] ? `/${segments[0]}` : null;
  if (!rootSlug) return null;

  const tree = await buildDocsTree(rootSlug).catch((error: unknown) =>
    degradeOutsideBuild(error, null, `docs tree of ${rootSlug}`),
  );
  if (!tree) return null;

  const label = (page: ChildPage) => labelForPage(page, locale, defaultLocale);

  const areas: DocsArea[] = tree.areas.map(({ page, children }) => ({
    slug: page.fullSlug,
    label: label(page),
    description: pickLocalizedValue(page.seoDescription, locale, defaultLocale),
    pageCount: flattenTree(children).length,
  }));

  const currentSlug = `/${segments.join("/")}`;
  const area = areaForSlug(currentSlug, areas);
  const active = area
    ? tree.areas.find(({ page }) => page.fullSlug === area.slug)
    : undefined;

  const nav = active
    ? buildDocsNav(
        [
          { page: active.page, children: [] },
          ...active.children.map(({ page, children }) => ({
            page,
            children: flattenTree(children),
          })),
        ],
        locale,
        defaultLocale,
      )
    : [];

  const searchItems = tree.areas.flatMap(({ page, children }) =>
    [page, ...flattenTree(children).map((entry) => entry.page)].map((entry) => ({
      slug: entry.fullSlug,
      label: label(entry),
      section: label(page),
      description: pickLocalizedValue(
        entry.seoDescription,
        locale,
        defaultLocale,
      ),
    })),
  );

  return {
    root: { slug: tree.root.fullSlug, label: label(tree.root) },
    areas,
    area,
    current: currentSlug,
    nav,
    searchItems,
    ui: docsUiFrom(tree.root.customFields, locale, defaultLocale),
  };
}
