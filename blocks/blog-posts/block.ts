import type { PageItem } from "@cmssy/types";
import { defineBlock, fields } from "@cmssy/react";
import Component from "./src/BlogPosts";
import { pageSelectorSlug, postsSortVars } from "./src/utils";

export interface BlogPostsData {
  items: PageItem[];
  hasMore: boolean;
}

export const blogPostsProps = {
  journal: fields.boolean({label: "Editorial index"}),
  picks: fields.repeater({
    label: "Featured articles",
    itemSchema: {
      article: fields.pageSelector({ label: "Article", multiple: false }),
      title: fields.text({ label: "Short headline" }),
      summary: fields.textarea({ label: "Short introduction" }),
      topic: fields.text({ label: "Cover topic" }),
      cover: fields.text({ label: "Cover title" }),
      palette: fields.select({ label: "Artwork", options: ["blue", "peach", "mint"] }),
    },
  }),
  covers: fields.repeater({
    label: "Additional article covers",
    itemSchema: {
      article: fields.pageSelector({ label: "Article", multiple: false }),
      cover: fields.text({ label: "Short cover title" }),
    },
  }),
  topics: fields.repeater({
    label: "Topic filters",
    itemSchema: {
      title: fields.text({ label: "Topic" }),
      palette: fields.select({ label: "Archive artwork", options: ["blue", "peach", "mint", "violet"] }),
      pages: fields.pageSelector({ label: "Articles", multiple: true }),
    },
  }),
  readLabel: fields.text({ label: "Read article" }),
  prevLabel: fields.text({ label: "Previous pick" }),
  nextLabel: fields.text({ label: "Next pick" }),
  archiveLabel: fields.text({ label: "Archive heading" }),
  moreLabel: fields.text({ label: "Load more" }),
  resetLabel: fields.text({ label: "Reset filters" }),
  badge: fields.text({ label: "Badge" }),
  heading: fields.text({
    label: "Heading",
  }),
  description: fields.textarea({ label: "Description" }),
  parentPage: fields.pageSelector({ label: "Parent Page", multiple: false }),
  postsPerPage: fields.select({
    label: "Posts per page",
options: ["3", "6", "9", "12"],
  }),
  sortPageType: fields.text({ label: "Sort: post page type" }),
  sortField: fields.text({ label: "Sort: date field, newest first" }),
  allLabel: fields.text({ label: "All categories" }),
  showSearch: fields.boolean({ label: "Show Search" }),
  layout: fields.select({
    label: "Layout",
options: ["grid", "list"],
    tab: "style",
  }),
  columns: fields.select({
    label: "Columns",
options: ["2", "3"],
    tab: "style",
  }),
  searchPlaceholder: fields.text({
    label: "Search Placeholder",
  }),
  loadingText: fields.text({
    label: "Loading Text",
  }),
  noResultsText: fields.text({
    label: "No Results Text",
  }),
};

export const blogPostsBlock = defineBlock({
  type: "blog-posts",
  category: "Blog",
  label: "Blog Posts",
  description:
    "Grid or list of blog post previews; for a blog index or a 'latest posts' section.",
  component: Component,
  loader: async ({ content, context }): Promise<BlogPostsData | null> => {
    const parentSlug = pageSelectorSlug(content.parentPage);
    if (!parentSlug) return null;

    // Search and topic filters need the full index, independent of the visible page size.
    const limit = content.journal ? 50 : Number(content.postsPerPage) || 9;
    const { loadPosts } = await import("./load-posts");
    return loadPosts({
      parentSlug,
      limit,
      offset: 0,
      locale: context?.locale?.current,
      ...postsSortVars(content),
    });
  },
  props: blogPostsProps,
});
