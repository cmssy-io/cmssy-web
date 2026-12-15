import { defineBlock, fields } from "@cmssy/react";
import Hero from "./Hero";
import { SCENE_TARGETS } from "./scene/types";

const SCENE_ON = { field: "variant", equals: "Classic" };

export const heroProps = {
  variant: fields.select({
    label: "Hero variant",
    options: ["Classic", "Hero 2", "Studio", "Projects"],
    defaultValue: "Classic",
    localized: true,
  }),
  projects: fields.object({
    label: "Design comparison",
    showWhen: { field: "variant", equals: "Projects" },
    itemSchema: {
      before: fields.text({ label: "Wireframe" }),
      after: fields.text({ label: "Design" }),
      slider: fields.text({ label: "Slider label" }),
      examples: fields.repeater({
        label: "Example projects",
        itemSchema: {
          label: fields.text({ label: "Project type" }),
          name: fields.text({ label: "Brand" }),
          title: fields.text({ label: "Cover title" }),
          caption: fields.text({ label: "Caption" }),
          image: fields.media({ label: "Cover" }),
          layout: fields.select({ label: "Layout", options: ["Editorial", "Shop", "Poster"] }),
        },
      }),
    },
  }),
  studio: fields.object({
    label: "Interactive cover",
    showWhen: { field: "variant", equals: "Studio" },
    itemSchema: {
      name: fields.text({ label: "Publication name" }),
      label: fields.text({ label: "Cover picker label" }),
      titleLabel: fields.text({ label: "Title input label" }),
      suffix: fields.text({ label: "Typing demo ending (appended after a space)" }),
      reset: fields.text({ label: "Reset action" }),
      covers: fields.repeater({
        label: "Covers",
        itemSchema: {
          image: fields.media({ label: "Cover photo" }),
          title: fields.text({ label: "Cover title" }),
          category: fields.text({ label: "Section" }),
        },
      }),
    },
  }),
  alternateEnding: fields.text({
    label: "Alternate heading ending",
    showWhen: { field: "variant", equals: "Hero 2" },
  }),
  headlineLead: fields.text({
    label: "Heading (before accent)",
    required: true,
  }),
  headlineAccent: fields.text({
    label: "Heading Accent Word",
  }),
  headlineTail: fields.text({
    label: "Heading (after accent)",
  }),
  subheading: fields.text({
    label: "Subheading",
  }),
  primaryButtonText: fields.text({
    label: "Primary Button Text",
  }),
  primaryButtonUrl: fields.link({
    label: "Primary Button URL",
  }),
  secondaryButtonText: fields.text({
    label: "Secondary Button Text",
  }),
  secondaryButtonUrl: fields.link({
    label: "Secondary Button URL",
  }),
  trustNote: fields.text({
    label: "Trust Line (mono)",
  }),

  homeLabel: fields.text({ label: "Home label", localized: true, showWhen: { field: "variant", equals: "Hero 2" } }),
  resetLabel: fields.text({ label: "Reset label", localized: true, showWhen: { field: "variant", equals: "Hero 2" } }),
  pauseLabel: fields.text({ label: "Pause label", localized: true, showWhen: { field: "variant", equals: "Hero 2" } }),
  resumeLabel: fields.text({ label: "Resume label", localized: true, showWhen: { field: "variant", equals: "Hero 2" } }),
  editLabel: fields.text({ label: "Headline input label", localized: true, showWhen: { field: "variant", equals: "Hero 2" } }),
  buttonLabel: fields.text({ label: "Button input label", localized: true, showWhen: { field: "variant", equals: "Hero 2" } }),
  responseLabel: fields.text({ label: "API panel label", localized: true, showWhen: { field: "variant", equals: "Hero 2" } }),
  demoLabel: fields.text({ label: "Demo label", localized: true, showWhen: { field: "variant", equals: "Hero 2" } }),
  showScene: fields.boolean({
    showWhen: SCENE_ON,
    label: "Show Animated Scene",
localized: false,
  }),

  siteBrand: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Demo Site Brand",
    localized: false,
  }),
  siteDomain: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Demo Site Domain",
    localized: false,
  }),
  siteNav: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Demo Site Nav (· separated)",
  }),
  siteHeadline: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Demo Site Starting Headline",
  }),
  siteButton: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Demo Site Starting Button",
  }),
  productName: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Product Name",
    localized: false,
  }),
  productPrice: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Product Price",
  }),
  productVariants: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Product Variants (Name:#hex · separated)",
  }),
  modelName: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Content Model Name",
    localized: false,
  }),
  modelFields: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Model Fields (name:Type · separated)",
    localized: false,
  }),
  adminLabel: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Admin Tab Label",
    localized: false,
  }),
  adminNav: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Admin Sidebar (· separated)",
  }),
  recordCount: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Model Record Count",
  }),
  addFieldLabel: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Add Field Button",
  }),
  addVariantLabel: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Add Variant Button",
  }),
  addDiscountLabel: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Add Discount Button",
  }),
  savedLabel: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Saved Toast",
  }),
  queryStatus: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: API Response Status",
    localized: false,
  }),
  agentName: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Agent Name",
    localized: false,
  }),
  chatTitle: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Chat Title",
  }),
  thinkingLabel: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Thinking Label",
  }),
  composerPlaceholder: fields.text({
    showWhen: SCENE_ON,
    label: "Scene: Chat Input Placeholder",
  }),
  steps: fields.repeater({
    showWhen: SCENE_ON,
    label: "Scene: Edits (played in a loop)",
    itemSchema: {
      prompt: fields.text({ label: "Prompt", required: true }),
      target: fields.select({
        label: "Edited Element",
options: SCENE_TARGETS,
        localized: false,
      }),
      text: fields.text({
        label:
          "New Value (text; #hex color for accent; variant name; new field name for model; label on the product for discount)",
        showWhen: { field: "target", notEquals: "layout" },
      }),
      detail: fields.text({
        label: "Variant: SKU Line in Panel",
        showWhen: { field: "target", equals: "variant" },
      }),
      color: fields.text({
        label: "Variant: Color (hex)",
        localized: false,
        showWhen: { field: "target", equals: "variant" },
      }),
      query: fields.text({
        label: "Variant: API Query Shown After Save",
        localized: false,
        showWhen: { field: "target", equals: "variant" },
      }),
      modelValue: fields.text({
        label: "Model: Value Shown on Site",
        showWhen: { field: "target", equals: "model" },
      }),
      modelQuery: fields.text({
        label: "Model: API Query Shown After Save",
        localized: false,
        showWhen: { field: "target", equals: "model" },
      }),
      discountCode: fields.text({
        label: "Discount: Code Created in Panel",
        showWhen: { field: "target", equals: "discount" },
      }),
      discountValue: fields.text({
        label: "Discount: Value in Panel (e.g. 10% off)",
        showWhen: { field: "target", equals: "discount" },
      }),
      tool: fields.text({
        label: "Tool Chips (join several with +)",
        localized: false,
      }),
      reply: fields.text({ label: "Agent Reply" }),
    },
  }),
};

export const heroBlock = defineBlock({
  type: "hero",
  category: "Marketing",
  label: "Hero",
  description:
    "Classic hero with an optional store scene or an interactive headline and API preview.",
  component: Hero,
  props: heroProps,
});
