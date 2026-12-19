import { defineBlock, fields } from "@cmssy/react";
import DocsRateLimits from "./DocsRateLimits";
import type { PublishedLimits } from "@/lib/limits";

export const docsRateLimitsProps = {
  title: fields.text({ label: "Title" }),
  description: fields.textarea({
    label: "Description",
  }),
  resourceHeader: fields.text({
    label: "Resource column header",
    defaultValue: "Endpoint",
    required: true,
  }),
  scopeHeader: fields.text({
    label: "Scope column header",
    defaultValue: "Counted per",
    required: true,
  }),
  limitHeader: fields.text({
    label: "Limit column header",
    defaultValue: "Limit",
    required: true,
  }),
  searchLabel: fields.text({ label: "Search placeholder", localized: true }),
  allLabel: fields.text({ label: "All scopes", localized: true }),
  resetLabel: fields.text({ label: "Reset filters", localized: true }),
  emptyLabel: fields.text({ label: "No matches", localized: true }),
  groups: fields.repeater({
    label: "Families",
    itemSchema: {
      key: fields.text({
        label: "Family key from the API",
        required: true,
        localized: false,
      }),
      label: fields.text({ label: "Heading", required: true }),
      description: fields.textarea({ label: "Intro line" }),
    },
  }),
  vocabulary: fields.repeater({
    label: "Words for the API's keys",
    itemSchema: {
      key: fields.text({
        label: "Key from the API",
        required: true,
        localized: false,
      }),
      label: fields.text({ label: "Word", required: true }),
    },
  }),
  adjustableLabel: fields.text({
    label: "Badge on a limit an operator can move",
  }),
  caveat: fields.textarea({
    label: "Caveat under every family",
  }),
};

export const docsRateLimitsBlock = defineBlock({
  type: "docs-rate-limits",
  category: "Docs",
  label: "Docs Rate Limits",
  description:
    "Protection-limit tables served from the API that enforces the limits, so the docs cannot disagree with the product.",
  component: DocsRateLimits,
  props: docsRateLimitsProps,
  loader: async (): Promise<{ published: PublishedLimits | null }> => {
    const { fetchPublishedLimits } = await import("@/lib/limits-server");
    return { published: await fetchPublishedLimits() };
  },
});
