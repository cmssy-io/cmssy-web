import { defineBlock, fields } from "@cmssy/react";
import Faq from "./Faq";

export const faqProps = {
  variant: fields.select({label:"FAQ layout",options:["Standard","Interactive"],localized:true}),
  "fig": fields.text({ label: "Fig Number" }),
  "eyebrow": fields.text({ label: "Eyebrow" }),
  "heading": fields.text({ label: "Heading", required: true }),
  "headingHighlight": fields.text({ label: "Heading Highlight" }),
  "description": fields.textarea({ label: "Description", placeholder: "Enter description" }),
  "faqs": fields.relation({ label: "FAQs", model: "faq-item", mode: "picked", multiple: true, sort: "order_asc" }),
  uiSearch: fields.text({ label: "Search placeholder", localized: true, showWhen: { field: "variant", equals: "Interactive" } }),
  uiClear: fields.text({ label: "Clear search", localized: true, showWhen: { field: "variant", equals: "Interactive" } }),
  uiExpand: fields.text({ label: "Expand all", localized: true, showWhen: { field: "variant", equals: "Interactive" } }),
  uiCollapse: fields.text({ label: "Collapse all", localized: true, showWhen: { field: "variant", equals: "Interactive" } }),
  uiEmpty: fields.text({ label: "No results", localized: true, showWhen: { field: "variant", equals: "Interactive" } }),
  uiResults: fields.text({ label: "Result count", localized: true, showWhen: { field: "variant", equals: "Interactive" } }),
  uiContactPrompt: fields.text({ label: "Contact prompt", localized: true, showWhen: { field: "variant", equals: "Interactive" } }),
  uiContactAction: fields.text({ label: "Contact button", localized: true, showWhen: { field: "variant", equals: "Interactive" } }),
  contactUrl: fields.link({ label: "Contact link", localized: true, showWhen: { field: "variant", equals: "Interactive" } }),
};

export const faqBlock = defineBlock({
  type: "faq",
  category: "Marketing",
  label: "Faq",
  description: "Accordion of frequently asked questions; near the end of a marketing or product page.",
  component: Faq,
  props: faqProps,
});
