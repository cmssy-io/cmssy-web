import { defineBlock, fields } from "@cmssy/react";
import Legal from "./Legal";

export const legalProps = {
  illustration: fields.select({ label: "Document illustration", options: ["privacy", "terms", "cookies"] }),
  contentsLabel: fields.text({ label: "Table of contents" }),
  searchLabel: fields.text({ label: "Search prompt" }),
  clearLabel: fields.text({ label: "Clear search" }),
  emptyLabel: fields.text({ label: "No matches" }),
  copyLabel: fields.text({ label: "Copy section link" }),
  copiedLabel: fields.text({ label: "Copy confirmation" }),
  printLabel: fields.text({ label: "Print action" }),
  settingsLabel: fields.text({ label: "Cookie settings action (optional)" }),
  badge: fields.text({ label: "Badge Text" }),
  heading: fields.text({ label: "Heading" }),
  headingHighlight: fields.text({
    label: "Heading Highlight",
  }),
  description: fields.textarea({
    label: "Description",
  }),
  showSummary: fields.boolean({
    label: "Show Summary Box",
  }),
  summaryTitle: fields.text({
    label: "Summary Title",
  }),
  summaryContent: fields.textarea({
    label: "Summary Content",
  }),
  sections: fields.repeater({
    label: "Document sections",
    itemSchema: {
      title: fields.text({ label: "Section Title", required: true }),
      content: fields.richText({ label: "Section Content", required: true }),
    },
  }),
  showFooterLinks: fields.boolean({
    label: "Show Footer Links",
  }),
  footerText: fields.text({
    label: "Footer Text",
  }),
  footerLinks: fields.repeater({
    label: "Footer Links",
    itemSchema: {
      text: fields.text({ label: "Link Text", required: true }),
      url: fields.link({ label: "URL", required: true }),
    },
  }),
  updatedLabel: fields.text({ label: "Last updated label" }),
  lastUpdated: fields.text({
    label: "Last Updated Date",
  }),
};

export const legalBlock = defineBlock({
  type: "legal",
  category: "Content",
  label: "Legal",
  description: "Long-form legal text such as terms or privacy; for a legal or policy page.",
  component: Legal,
  // Sanitize CMS-authored legal HTML server-side (stored-XSS guard). Runs during
  // SSR; the sanitized per-section HTML is passed to the (client) component as
  // `data.sections`. sanitize-html is dynamically imported so it never enters
  // the client bundle. The component falls back to escaped text when `data` is
  // absent (e.g. the editor, where the loader doesn't run).
  loader: async ({ content }): Promise<{ sections: string[] }> => {
    const rawSections = Array.isArray(content.sections)
      ? (content.sections as Array<{ content?: unknown }>)
      : [];
    if (rawSections.length === 0) return { sections: [] };

    const { default: sanitizeHtml } = await import("sanitize-html");
    const options = {
      allowedTags: [
        "p",
        "strong",
        "em",
        "ul",
        "ol",
        "li",
        "a",
        "h2",
        "h3",
        "h4",
        "br",
        "table",
        "thead",
        "tbody",
        "tr",
        "th",
        "td",
        "code",
      ],
      allowedAttributes: { a: ["href", "target", "rel"] },
      // Only safe URL schemes for links (no javascript:/data:).
      allowedSchemes: ["http", "https", "mailto", "tel"],
      transformTags: {
        // Enforce rel only on links that open a new tab, and merge with any
        // existing rel tokens (e.g. nofollow) rather than overwriting them.
        a: (tagName: string, attribs: Record<string, string>) => {
          if (attribs.target === "_blank") {
            const tokens = new Set(
              (attribs.rel || "").split(/\s+/).filter(Boolean),
            );
            tokens.add("noopener");
            tokens.add("noreferrer");
            attribs.rel = Array.from(tokens).join(" ");
          }
          return { tagName, attribs };
        },
      },
    };

    const sections = rawSections.map((s) =>
      sanitizeHtml(typeof s?.content === "string" ? s.content : "", options),
    );
    return { sections };
  },
  props: legalProps,
});
