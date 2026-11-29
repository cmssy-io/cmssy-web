import { defineBlock, fields } from "@cmssy/react";
import DocsCallout from "./DocsCallout";

export type DocsCalloutData = { contentHtml: string };

export const docsCalloutProps = {
  type: fields.select({
    label: "Type",
    defaultValue: "info",
    required: true,
    options: ["info", "tip", "warning", "danger", "note"],
  }),
  style: fields.select({
    label: "Style",
options: ["card", "accent-border"],
    tab: "style",
  }),
  title: fields.text({ label: "Title", placeholder: "Optional title" }),
  content: fields.richText({ label: "Content", required: true }),
};

export const docsCalloutBlock = defineBlock({
  type: "docs-callout",
  category: "Docs",
  label: "Docs Callout",
  description:
    "Highlighted note, warning or tip callout; inline within documentation content.",
  component: DocsCallout,
  loader: async ({ content }): Promise<DocsCalloutData> => {
    const { highlightRichTextCode } = await import("@/lib/highlight-html");
    const raw = typeof content.content === "string" ? content.content : "";
    return { contentHtml: await highlightRichTextCode(raw) };
  },
  props: docsCalloutProps,
});
