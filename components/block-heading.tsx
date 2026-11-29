import { createElement, type ReactNode } from "react";
import { pageTitleTag, type HeadingTag } from "@/lib/page-title";

/**
 * A block's top-level title: `<h1>` when this block is the page title (the
 * route's pick, lib/page-title.ts), `<h2>` otherwise. Without the route's
 * pick (the editor) it renders `fallback`, the level the block always had.
 *
 * No hooks and no "use client": server and client blocks both render it.
 */
export function BlockHeading({
  block,
  content,
  context,
  fallback = "h2",
  className,
  children,
}: {
  /** The block's type, as registered in lib/page-title.ts BLOCK_TITLES. */
  block: string;
  /** The block's content, exactly as it was handed to the block. */
  content: object;
  context?: { app?: unknown } | null;
  fallback?: HeadingTag;
  className?: string;
  children: ReactNode;
}) {
  return createElement(
    pageTitleTag(block, content, context?.app, fallback),
    { className },
    children,
  );
}
