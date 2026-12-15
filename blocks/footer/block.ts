import { defineBlock, fields } from "@cmssy/react";
import Footer from "./Footer";

export const footerProps = {
  resourceLinks: fields.repeater({label:"Technical links",localized:true,itemSchema:{
    name:fields.text({label:"Label"}),href:fields.link({label:"URL"}),
  }}),
  "logo": fields.media({ label: "Logo" }),
  "logoText": fields.text({ label: "Logo Text" }),
  "tagline": fields.textarea({ label: "Tagline" }),
  "linkColumns": fields.repeater({ label: "Link Columns", itemSchema: {
    "title": fields.text({ label: "Column Title", required: true }),
    "links": fields.repeater({ label: "Links", itemSchema: {
      "name": fields.text({ label: "Link Text", required: true }),
      "href": fields.link({ label: "URL", required: true })
    } })
  } }),
  "showSocial": fields.boolean({ label: "Show Social Links" }),
  "twitterUrl": fields.link({ label: "Twitter/X URL" }),
  "githubUrl": fields.link({ label: "GitHub URL" }),
  "linkedinUrl": fields.link({ label: "LinkedIn URL" }),
  "youtubeUrl": fields.link({ label: "YouTube URL" }),
  "metaLine": fields.text({ label: "Meta Line (mono)", placeholder: "This site ships llms.txt + schema.org" }),
  "builtOnText": fields.text({ label: "Built-on Text (mono)", placeholder: "Built on cmssy" }),
  "copyrightText": fields.text({ label: "Copyright Text" }),
  "showLanguageSwitcher": fields.boolean({ label: "Show Language Switcher" }),
  uiNavigation: fields.text({ label: "Footer navigation", localized: true }),
  uiTop: fields.text({ label: "Back to top", localized: true }),
  uiClose: fields.text({ label: "Close", localized: true }),
  uiInspect: fields.text({ label: "Inspect footer data", localized: true }),
  uiLanguage: fields.text({ label: "Language switcher", localized: true }),
  statusOperational: fields.text({ label: "Status operational", localized: true }),
  statusDegraded: fields.text({ label: "Status degraded", localized: true }),
  statusDowntime: fields.text({ label: "Status downtime", localized: true }),
  statusMaintenance: fields.text({ label: "Status maintenance", localized: true }),
  statusUnknown: fields.text({ label: "Status unknown", localized: true }),
};

export const footerBlock = defineBlock({
  type: "footer",
  category: "Layout",
  label: "Footer",
  description: "Site footer with links and legal (layout block); bottom of every page.",
  layoutRegions: ["footer"],
  component: Footer,
  props: footerProps,
});
