/**
 * Blocks that render the page's `<h1>` themselves. Keep in step with the
 * blocks: grep for `<h1` under blocks/.
 */
export const PAGE_TITLE_BLOCKS: ReadonlySet<string> = new Set([
  "about",
  "blog-post-hero",
  "changelog",
  "docs-hero",
  "hero",
  "legal",
  "not-found",
  "roadmap",
]);

/** The fields of a page block this needs; the SDK's block has more. */
export interface PageBlockLike {
  type?: string | null;
  isActive?: boolean | null;
}

/**
 * Whether the docs-article on this page may render its title as the page's
 * `<h1>`: only when no block above it already does. A blog post opens with
 * blog-post-hero, which owns the h1, and the article body below it used to
 * add a second one. A docs page whose only title is the article keeps it.
 *
 * An inactive block renders nothing, so it does not count.
 */
export function articleTitleIsPageTitle(
  blocks: readonly PageBlockLike[] | null | undefined,
): boolean {
  for (const block of blocks ?? []) {
    if (block.isActive === false) continue;
    if (block.type === "docs-article") return true;
    if (block.type && PAGE_TITLE_BLOCKS.has(block.type)) return false;
  }
  return true;
}
