import { defineBlock, fields } from "@cmssy/react";
import Features from "./Features";

export const featuresProps = {
  fig: fields.text({ label: "Fig Number" }),
  eyebrow: fields.text({ label: "Eyebrow" }),
  heading: fields.text({
    label: "Heading",
    defaultValue: "Heading",
    required: true,
  }),
  headingHighlight: fields.text({
    label: "Heading Highlight",
  }),
  description: fields.textarea({
    label: "Description",
    placeholder: "Enter description",
  }),
  features: fields.repeater({
    label: "Features",
    itemSchema: {
      title: fields.text({
        label: "Title",
        defaultValue: "Feature Title",
        required: true,
      }),
      description: fields.textarea({
        label: "Description",
        defaultValue: "Feature description goes here.",
        required: true,
      }),
      stat: fields.text({
        label: "Mono Stat",
        placeholder: "e.g. 15 field types",
      }),
      demo: fields.select({
        label: "Interactive example (PL/EN)",
        options: ["auto", "none", "history", "commerce", "forms", "webhooks", "permissions", "languages"],
      }),
      color: fields.color({ label: "Color" }),
      hoverColor: fields.color({ label: "Hover Color" }),
      icon: fields.select({
        label: "Icon",
        options: [
          "ZapIcon",
          "SparklesIcon",
          "GlobeAltIcon",
          "LayersIcon",
          "PaintBrushIcon",
          "LightningBoltIcon",
          "CloudIcon",
          "LockClosedIcon",
          "CogIcon",
          "ChartBarIcon",
          "DeviceMobileIcon",
          "UsersIcon",
          "ShieldCheckIcon",
          "BlocksIcon",
        ],
      }),
    },
  }),
};

export const featuresBlock = defineBlock({
  type: "features",
  category: "Marketing",
  label: "Features",
  description:
    "Feature grid with optional interactive examples for publishing, commerce, contact forms, integrations, access and localization.",
  component: Features,
  props: featuresProps,
});
