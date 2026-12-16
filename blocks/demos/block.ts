import { defineBlock, fields } from "@cmssy/react";
import type { DemoData } from "./catalog";
import Demos from "./Demos";

export const demosProps = {
  slug: fields.text({ label: "Product slug in cmssy-demo", localized: false }),
  gallery: fields.text({ label: "Gallery label" }),
  snapshot: fields.text({ label: "Fallback prices label" }),
  stock: fields.text({ label: "Stock label" }),
  units: fields.text({ label: "API price units" }),
  api: fields.text({ label: "API data label" }),
  savings: fields.text({ label: "Discount label" }),
  tryIt: fields.text({ label: "Comparison link" }),
  eyebrow: fields.text({ label: "Project" }),
  heading: fields.text({ label: "Title", required: true }),
  description: fields.textarea({ label: "Introduction" }),
  product: fields.text({ label: "Product name" }),
  sku: fields.text({ label: "SKU" }),
  image: fields.media({ label: "Product photo" }),
  quantity: fields.text({ label: "Quantity label" }),
  unit: fields.text({ label: "Unit price label" }),
  total: fields.text({ label: "Total label" }),
  currency: fields.text({ label: "ISO currency" }),
  tiers: fields.repeater({
    label: "Example volume prices",
    itemSchema: {
      count: fields.number({ label: "Minimum quantity" }),
      price: fields.number({ label: "Price per unit" }),
    },
  }),
  loading: fields.text({ label: "Store loading label" }),
  view: fields.text({ label: "Store preview button" }),
  code: fields.text({ label: "Code panel button" }),
  compare: fields.text({ label: "Comparison heading" }),
  open: fields.text({ label: "Product link label" }),
  source: fields.text({ label: "Source link label" }),
  apps: fields.repeater({
    label: "Storefronts",
    itemSchema: {
      title: fields.text({ label: "Framework" }),
      description: fields.text({ label: "What to try" }),
      path: fields.text({ label: "Source file" }),
      snippet: fields.textarea({ label: "Source excerpt" }),
      url: fields.link({ label: "Live product" }),
      repo: fields.link({ label: "Example repository" }),
    },
  }),
};

export const demosBlock = defineBlock({
  type: "demos",
  category: "Marketing",
  label: "Storefront comparison",
  component: Demos,
  loader: async ({ content, context }): Promise<DemoData> => {
    if (!content.slug) return null;
    const { loadDemo } = await import("./catalog");
    return loadDemo(String(content.slug), context?.locale?.current);
  },
  props: demosProps,
});
