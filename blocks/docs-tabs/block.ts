import { defineBlock, fields } from "@cmssy/react";
import DocsTabs from "./DocsTabs";

export type DocsTabsData = { tabsHtml: string[] };

export const docsTabsProps = {
  showcase: fields.boolean({ label: "Show as a code showcase" }),
  preview: fields.object({
    label: "Interactive example",
    showWhen: { field: "showcase", equals: true },
    itemSchema: {
      label: fields.text({ label: "Example heading" }),
      field: fields.text({ label: "Editable field label" }),
      previous: fields.text({ label: "Previous draft title" }),
      initial: fields.text({ label: "Default title" }),
      image: fields.media({ label: "Default cover" }),
      draft: fields.text({ label: "Draft status" }),
    },
  }),
  copyLabel: fields.text({ label: "Copy code", localized: true, showWhen: { field: "showcase", equals: true } }),
  copiedLabel: fields.text({ label: "Copied confirmation", localized: true, showWhen: { field: "showcase", equals: true } }),
  noPermissionLabel: fields.text({ label: "Manual copy hint ({key})", localized: true, showWhen: { field: "showcase", equals: true } }),
  tabs: fields.repeater({
    label: "Tabs",
    itemSchema: {
      label: fields.text({ label: "Tab Label", required: true }),
      result: fields.select({
        label: "Example output",
        options: ["json", "page", "diff", "field"],
      }),
      icon: fields.text({
        label: "Icon Name",
        placeholder: "e.g., Terminal, Package",
      }),
      content: fields.richText({ label: "Tab Content", required: true }),
    },
  }),
  defaultTab: fields.number({ label: "Default Tab Index" }),
  syncKey: fields.text({
    label: "Sync Group",
    placeholder: "e.g., framework",
    localized: false,
    helperText:
      "Tab blocks with the same group switch together and remember the reader's choice, matched by tab label.",
  }),
  variant: fields.select({
    label: "Tab Style",
options: ["underline", "pills", "bordered"],
    tab: "style",
  }),
};

export const docsTabsBlock = defineBlock({
  type: "docs-tabs",
  category: "Docs",
  label: "Docs Tabs",
  description:
    "Tabbed content switcher (e.g. code per language); inline within documentation.",
  component: DocsTabs,
  // Server-side: syntax-highlight code blocks inside each tab's richText (shiki),
  // same as docs-article. shiki is heavy and async so it stays off the client;
  // the component falls back to raw tab content when the loader hasn't run.
  loader: async ({ content }): Promise<DocsTabsData> => {
    const tabs = Array.isArray(content.tabs) ? content.tabs : [];
    const { highlightRichTextCode } = await import("@/lib/highlight-html");
    const tabsHtml = await Promise.all(
      tabs.map((tab) => {
        const raw =
          tab && typeof (tab as { content?: unknown }).content === "string"
            ? (tab as { content: string }).content
            : "";
        return highlightRichTextCode(raw);
      }),
    );
    return { tabsHtml };
  },
  props: docsTabsProps,
});
