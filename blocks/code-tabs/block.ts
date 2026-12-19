import { defineBlock, fields } from "@cmssy/react";
import CodeTabs from "./CodeTabs";

export const codeTabsProps = {
  fig: fields.text({ label: "Fig Number" }),
  eyebrow: fields.text({
    label: "Eyebrow",
  }),
  heading: fields.text({
    label: "Heading",
    required: true,
  }),
  description: fields.textarea({
    label: "Description",
  }),
  equalHeight: fields.boolean({
    label: "Equal Height Tabs",
  }),
  copyLabel: fields.text({ label: "Copy", localized: true }),
  copiedLabel: fields.text({ label: "Copied", localized: true }),
  manualLabel: fields.text({ label: "Manual copy hint", localized: true }),
  replayLabel: fields.text({ label: "Replay animation", localized: true }),
  tabs: fields.repeater({
    label: "Tabs",
    itemSchema: {
      label: fields.text({ label: "Tab Label", required: true }),
      logo: fields.media({ label: "Tab icon" }),
      view: fields.select({ label: "Output view", options: ["code", "page", "json", "agent"] }),
      address: fields.text({ label: "Preview address", showWhen: { field: "view", equals: "page" } }),
      button: fields.text({ label: "Preview button", showWhen: { field: "view", equals: "page" } }),
      operation: fields.text({ label: "Tool call", showWhen: { field: "view", equals: "agent" } }),
      comment: fields.text({
        label: "File name or context",
        placeholder: "app/page.tsx",
      }),
      code: fields.textarea({ label: "Code", required: true }),
      resultLabel: fields.text({
        label: "Result Label",
        placeholder: "e.g. response",
      }),
      result: fields.textarea({
        label: "Result",
        placeholder: "What this snippet actually produces",
      }),
    },
  }),
};

export const codeTabsBlock = defineBlock({
  type: "code-tabs",
  category: "Marketing",
  label: "Code Tabs",
  description:
    "Dark tabbed code terminal showing the developer surface (SDK, GraphQL, MCP) with a FIG eyebrow heading.",
  component: CodeTabs,
  props: codeTabsProps,
});
