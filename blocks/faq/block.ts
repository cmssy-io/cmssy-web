import { defineBlock, fields } from "@cmssy/react";
import Faq from "./Faq";

export const faqProps = {
  uiSearch: fields.text({ label: "search", localized: true }),
  uiClear: fields.text({ label: "clear", localized: true }),
  uiExpand: fields.text({ label: "expand", localized: true }),
  uiCollapse: fields.text({ label: "collapse", localized: true }),
  uiEmpty: fields.text({ label: "empty", localized: true }),
  uiResults: fields.text({ label: "results", localized: true }),
  uiContactPrompt: fields.text({ label: "contact prompt", localized: true }),
  uiContactAction: fields.text({ label: "contact action", localized: true }),
  variant: fields.select({label:"FAQ layout",options:["Standard","Interactive"],localized:true}),
  contactUrl: fields.link({label:"Contact link",localized:true}),
  "fig": fields.text({ label: "Fig Number" }),
  "eyebrow": fields.text({ label: "Eyebrow" }),
  "heading": fields.text({ label: "Heading", required: true }),
  "headingHighlight": fields.text({ label: "Heading Highlight" }),
  "description": fields.textarea({ label: "Description", placeholder: "Enter description" }),
  "faqs": fields.relation({ label: "FAQs", model: "faq-item", mode: "picked", multiple: true, sort: "order_asc" })
};

export const faqBlock = defineBlock({
  type: "faq",
  category: "Marketing",
  label: "Faq",
  description: "Accordion of frequently asked questions; near the end of a marketing or product page.",
  component: Faq,
  props: faqProps,
});
