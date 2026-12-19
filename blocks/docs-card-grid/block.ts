import { defineBlock, fields } from "@cmssy/react";
import DocsCardGrid from "./DocsCardGrid";

export const docsCardGridProps = {
  fig: fields.text({
    label: "FIG Number",
    placeholder: "e.g., 1.0",
    localized: false,
  }),
  eyebrow: fields.text({ label: "Eyebrow", placeholder: "e.g., Start here" }),
  heading: fields.text({ label: "Section Heading" }),
  description: fields.textarea({ label: "Section Description" }),
  columns: fields.select({
    label: "Columns",
options: ["2", "3", "4"],
    tab: "style",
  }),
  band: fields.select({
    label: "Band",
options: ["paper", "muted", "ink"],
    tab: "style",
  }),
  cards: fields.repeater({
    label: "Cards",
    itemSchema: {
      icon: fields.text({
        label: "Icon Name",
        placeholder: "e.g., Rocket, Blocks, BookOpen",
        helperText: "Use a supported Lucide icon or DiagramFlow, DiagramBlock, DiagramFields, DiagramMCP for an illustrated card.",
      }),
      title: fields.text({ label: "Title", required: true }),
      description: fields.textarea({ label: "Description" }),
      url: fields.link({ label: "URL", required: true }),
    },
  }),
};

export const docsCardGridBlock = defineBlock({
  type: "docs-card-grid",
  category: "Docs",
  label: "Docs Card Grid",
  description:
    "Grid of navigational cards linking to docs sections; for a docs landing page.",
  component: DocsCardGrid,
  props: docsCardGridProps,
});
