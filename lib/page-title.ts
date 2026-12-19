/**
 * One `<h1>` per page. The first block on the page that renders a block title
 * is the page title and renders it as `<h1>`; every other block title is an
 * `<h2>`. The route picks that block once from the page's blocks
 * (selectPageTitle) and hands it to every block through `context.app.pageTitle`;
 * each block asks pageTitleTag which tag its title gets (components/block-heading).
 *
 * A block is not told its own id, so the route names the winner by type and by
 * the title text it renders, computed by the same BLOCK_TITLES entry on both
 * sides. Two blocks of one type with the same title on one page would both
 * match; `pnpm check:h1` catches that.
 */

/** The fields of a page block this needs; the SDK's block has more. */
export interface PageBlockLike {
  id?: string | null;
  type?: string | null;
  content?: unknown;
  isActive?: boolean | null;
}

export type HeadingTag = "h1" | "h2";

/** The page-title block, as the route hands it to the blocks. */
export interface PageTitle {
  blockId: string;
  type: string;
  text: string;
}

type Content = Record<string, unknown>;
type TitleOf = (content: Content) => string;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** A title made of these fields, in order; empty when they all are. */
function fields(...keys: string[]): TitleOf {
  return (content) =>
    keys
      .map((key) => text(content[key]))
      .filter(Boolean)
      .join(" ");
}

/**
 * Every block that renders a top-level title, and the fields that title is
 * made of. A block missing here never takes the page title; a block listed
 * here with an empty title (in the reader's language) does not either. Keep in
 * step with the blocks: every one of them renders its title through
 * BlockHeading with the same type.
 */
export const BLOCK_TITLES: Readonly<Record<string, TitleOf>> = {
  about: fields("heading", "headingHighlight"),
  "ai-differentiator": fields("heading"),
  "blog-post-hero": fields("title"),
  "blog-posts": fields("heading"),
  changelog: fields("heading", "headingHighlight"),
  "code-tabs": fields("heading"),
  "comparison-table": fields("heading"),
  contact: fields("heading", "headingHighlight"),
  cta: fields("heading", "headingLine2"),
  demos: fields("heading"),
  "docs-areas": fields("heading"),
  "docs-article": fields("title"),
  "docs-card-grid": fields("heading"),
  "docs-hero": fields("heading"),
  "docs-steps": fields("heading"),
  faq: fields("heading", "headingHighlight"),
  features: fields("heading", "headingHighlight"),
  help: fields("heading"),
  security: fields("heading"),
  hero: fields("headlineLead", "headlineAccent", "headlineTail"),
  "hero-2": fields("headlineLead", "headlineAccent", "headlineTail"),
  legal: fields("heading", "headingHighlight"),
  "not-found": fields("title"),
  "plan-comparison": fields("heading"),
  pricing: fields("heading"),
  roadmap: fields("heading", "headingHighlight"),
  "two-audiences": fields("heading"),
};

/** The title this block renders for this content; "" when it renders none. */
export function blockTitle(type: string, content: unknown): string {
  const titleOf = Object.prototype.hasOwnProperty.call(BLOCK_TITLES, type)
    ? BLOCK_TITLES[type]
    : undefined;
  if (!titleOf || !isRecord(content)) return "";
  return titleOf(content);
}

function isRecord(value: unknown): value is Content {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * A block's content in one language, folded the way the SDK folds it before a
 * block renders (getBlockContentForLanguage): fields outside the language keys,
 * then the default language, then the reader's.
 */
export function localizeContent(
  content: unknown,
  locale: string,
  defaultLocale: string,
  enabledLocales?: readonly string[],
): Content {
  if (!isRecord(content)) return {};
  const isLocale = enabledLocales?.length
    ? (key: string) => enabledLocales.includes(key)
    : (key: string) => /^[a-z]{2}(-[A-Za-z]{2})?$/.test(key);
  const byLocale: Record<string, Content> = {};
  const shared: Content = {};
  for (const [key, value] of Object.entries(content)) {
    if (isLocale(key) && isRecord(value)) byLocale[key] = value;
    else shared[key] = value;
  }
  const first = Object.keys(byLocale)[0];
  if (first === undefined) return { ...content };
  const base = byLocale[defaultLocale] ?? byLocale[first];
  const active = byLocale[locale] ?? base;
  return { ...shared, ...base, ...active };
}

/**
 * The page-title block: the first active block, in render order, whose title
 * is not empty in the reader's language. Null when no block renders a title.
 * Takes the page's content blocks only - header, footer and sidebar are layout
 * blocks and are never in this list.
 */
export function selectPageTitle(
  blocks: readonly PageBlockLike[] | null | undefined,
  locale: string,
  defaultLocale: string,
  enabledLocales?: readonly string[],
): PageTitle | null {
  for (const block of blocks ?? []) {
    if (block.isActive === false || !block.type) continue;
    const title = blockTitle(
      block.type,
      localizeContent(block.content, locale, defaultLocale, enabledLocales),
    );
    if (title) {
      return { blockId: block.id ?? "", type: block.type, text: title };
    }
  }
  return null;
}

function isPageTitle(value: unknown): value is PageTitle {
  return (
    isRecord(value) &&
    typeof value.type === "string" &&
    typeof value.text === "string"
  );
}

/**
 * The tag a block's title renders as. `app` is the block's `context.app`.
 * Without the route's word - the editor, or any renderer that did not run
 * selectPageTitle - the block keeps `fallback`, the level it always had.
 */
export function pageTitleTag(
  type: string,
  content: unknown,
  app: unknown,
  fallback: HeadingTag,
): HeadingTag {
  if (!isRecord(app) || !("pageTitle" in app)) return fallback;
  const pageTitle = app.pageTitle;
  if (!isPageTitle(pageTitle)) return "h2";
  return pageTitle.type === type &&
    pageTitle.text === blockTitle(type, content)
    ? "h1"
    : "h2";
}
