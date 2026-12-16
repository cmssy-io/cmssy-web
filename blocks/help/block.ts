import { defineBlock, fields } from "@cmssy/react";
import type { DocsSearchItem } from "@/lib/docs-search-rank";
import Help from "./Help";

export const helpProps = {
  eyebrow: fields.text({ label: "Section label" }),
  heading: fields.text({ label: "Heading", required: true }),
  search: fields.text({ label: "Search prompt", required: true }),
  clear: fields.text({ label: "Clear search" }),
  suggestions: fields.repeater({
    label: "Suggested searches",
    itemSchema: { term: fields.text({ label: "Search term" }) },
  }),
  topics: fields.text({ label: "Topic navigation" }),
  all: fields.text({ label: "All topics" }),
  results: fields.text({ label: "Results heading" }),
  empty: fields.text({ label: "No matches" }),
  hint: fields.text({ label: "No matches advice" }),
  copy: fields.text({ label: "Copy answer link" }),
  copied: fields.text({ label: "Copied confirmation" }),
  manual: fields.text({ label: "Manual copy prompt" }),
  guide: fields.text({ label: "Read guide" }),
  docs: fields.text({ label: "Documentation" }),
  docsUrl: fields.link({ label: "Documentation link" }),
  status: fields.text({ label: "Service status" }),
  statusUrl: fields.link({ label: "Status page" }),
  support: fields.text({ label: "Contact heading" }),
  description: fields.textarea({ label: "Support instructions" }),
  contact: fields.text({ label: "Contact action" }),
  contactUrl: fields.link({ label: "Contact page" }),
  email: fields.text({ label: "Support email" }),
  groups: fields.repeater({
    label: "Topics",
    itemSchema: {
      title: fields.text({ label: "Topic", required: true }),
      icon: fields.select({ label: "Icon", options: ["pages","code","account","content","billing"] }),
      solutions: fields.repeater({
        label: "Solutions",
        itemSchema: {
          anchor: fields.text({ label: "Stable answer ID (unique, same across languages)" }),
          question: fields.text({ label: "Problem", required: true }),
          answer: fields.textarea({ label: "Steps (one per line)", required: true }),
          keywords: fields.text({ label: "Other search terms" }),
          url: fields.link({ label: "Guide or resource" }),
          action: fields.text({ label: "Custom link label" }),
        },
      }),
    },
  }),
};

export const helpBlock = defineBlock({
  type: "help",
  category: "Docs",
  label: "Help center",
  props: helpProps,
  component: Help,
  loader: async ({ context, content }): Promise<DocsSearchItem[]> => {
    const path = String(content.docsUrl || "").split("/").filter(Boolean);
    if (!path.length || !context?.locale) return [];
    const { loadDocsSection } = await import("@/lib/docs-section");
    const section = await loadDocsSection(path, context.locale.current, context.locale.default);
    return section?.searchItems ?? [];
  },
});
