import { localizeContent, type PageBlockLike } from "./page-title";
import { labelForPage } from "./docs-nav";
import { docsUiFrom, type DocsUi } from "./docs-ui";
import type { ChildPage } from "@/services/pages";
import { pageSelectorSlug } from "@/blocks/blog-posts/src/utils";

type Pick = { article?: unknown; palette?: string; cover?: string; title?: string };
type Topic = { pages?: unknown; palette?: string };
export type Reading = {
  slug: string;
  author?: string;
  journalTitle?: string;
  title?: string;
  excerpt?: string;
  cover?: string;
  palette?: string;
  ui: DocsUi;
  next?: { slug: string; title: string; label?: string; cover?: string; palette?: string };
};

export function readingFor(
  slug: string, hero: PageBlockLike, index: PageBlockLike | undefined,
  siblings: ChildPage[], docs: ChildPage | undefined, locale: string, base: string,
): Reading {
  const post = localizeContent(hero.content, locale, base);
  const journal = localizeContent(index?.content, locale, base);
  const picks: Pick[] = Array.isArray(journal.picks) ? journal.picks : [];
  const topics: Topic[] = Array.isArray(journal.topics) ? journal.topics : [];
  const covers: Pick[] = Array.isArray(journal.covers) ? journal.covers : [];
  function coverFor(path: string) {
    return [...picks, ...covers].find(p => p.cover && pageSelectorSlug(p.article) === path)?.cover;
  }
  const selected = picks.find(p => pageSelectorSlug(p.article) === slug);
  const groups = topics.map(t => ({
    palette: t.palette,
    slugs: (Array.isArray(t.pages) ? t.pages : [t.pages]).map(pageSelectorSlug),
  }));
  const group = groups.find(t => t.slugs.includes(slug));
  const others = siblings.filter(p => p.fullSlug !== slug && p.pageType === "post");
  const order = group?.slugs ?? siblings.map(p => p.fullSlug);
  const start = order.indexOf(slug) + 1;
  const next = [...order.slice(start), ...order.slice(0,start)]
    .map(s => others.find(p => p.fullSlug === s)).find(Boolean) ?? others[0];
  const featured = picks.find(p => pageSelectorSlug(p.article) === next?.fullSlug);
  return {
    slug,
    journalTitle: typeof journal.heading === "string" ? journal.heading : undefined,
    author: typeof post.author === "string" ? post.author : undefined,
    title: typeof post.title === "string" ? post.title : undefined,
    excerpt: typeof post.excerpt === "string" ? post.excerpt : undefined,
    palette: selected?.palette || group?.palette,
    cover: coverFor(slug) || labelForPage(siblings.find(p => p.fullSlug === slug) ?? {fullSlug:slug}, locale, base),
    ui: docsUiFrom(docs?.customFields, locale, base),
    next: next && {
      slug: next.fullSlug,
      cover: coverFor(next.fullSlug) || labelForPage(next, locale, base),
      palette: featured?.palette || groups.find(t => t.slugs.includes(next.fullSlug))?.palette,
      label: typeof journal.nextLabel === "string" ? journal.nextLabel : undefined,
      title: featured?.title || labelForPage(next, locale, base),
    },
  };
}
