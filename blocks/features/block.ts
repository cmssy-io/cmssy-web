import { defineBlock, fields } from "@cmssy/react";
import Features from "./Features";

export const featuresProps = {
  presentation: fields.select({ label: "Presentation", options: ["Grid", "Tour", "Lab", "Directory", "Services"] }),
  offer: fields.object({
    label: "Service details",
    showWhen: { field: "presentation", equals: "Services" },
    itemSchema: {
      label: fields.text({ label: "Deliverables heading" }),
      action: fields.text({ label: "Contact action" }),
      url: fields.link({ label: "Contact destination" }),
    },
  }),
  lab: fields.object({
    label: "Magazine demo",
    showWhen: { field: "presentation", equals: "Lab" },
    itemSchema: {
      brand: fields.text({ label: "Masthead" }),
      issue: fields.text({ label: "Issue" }),
      cover: fields.media({ label: "Panorama" }),
      headline: fields.text({ label: "Cover title" }),
      edit: fields.text({ label: "Edit title" }),
      crop: fields.text({ label: "Crop position" }),
      order: fields.text({ label: "Article order" }),
      up: fields.text({ label: "Move up" }),
      down: fields.text({ label: "Move down" }),
      desktop: fields.text({ label: "Desktop" }),
      phone: fields.text({ label: "Phone" }),
      reset: fields.text({ label: "Reset" }),
    },
  }),
  anchor: fields.text({ label: "Section ID" }),
  playback: fields.object({
    label: "Playback controls",
    showWhen: { field: "presentation", equals: "Tour" },
    itemSchema: {
      play: fields.text({ label: "Play" }),
      pause: fields.text({ label: "Pause" }),
      fullscreen: fields.text({ label: "Fullscreen" }),
      exit: fields.text({ label: "Exit fullscreen" }),
    },
  }),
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
    label: "Feature cards",
    collapsible: true,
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
        label: "Interactive example",
        options: ["auto", "none", "history", "commerce", "forms", "webhooks", "permissions", "languages", "recording", "link", "article", "service"],
      }),
      service: fields.object({
        label: "Service example",
        showWhen: { field: "demo", equals: "service" },
        itemSchema: {
          value: fields.text({ label: "Form option value" }),
          kind: fields.select({ label: "Preview", options: ["schedule", "review", "launch"] }),
          caption: fields.text({ label: "Example caption" }),
          labels: fields.textarea({ label: "Preview labels (one per line)" }),
          image: fields.media({ label: "Launch image", showWhen: { field: "kind", equals: "launch" } }),
        },
      }),
      deliverables: fields.textarea({
        label: "Deliverables (one per line)",
        showWhen: { field: "demo", equals: "service" },
      }),
      thumbnail: fields.media({ label: "Article image", showWhen: { field: "demo", equals: "article" } }),
      recording: fields.object({
        label: "Product demo",
        showWhen: { field: "demo", equals: "recording" },
        itemSchema: {
          poster: fields.media({ label: "Poster or screenshot" }),
          video: fields.media({ label: "Recording" }),
        },
      }),
      link: fields.link({ label: "Documentation page", showWhen: { field: "demo", equals: "link" } }),
      history: fields.object({
        label: "Version history",
        showWhen: { field: "demo", equals: "history" },
        itemSchema: {
          magazine: fields.text({ label: "Magazine name" }),
          cityImage: fields.media({ label: "City cover" }),
          city: fields.text({ label: "City cover title" }),
          sky: fields.text({ label: "City cover subtitle" }),
          houseImage: fields.media({ label: "House cover" }),
          house: fields.text({ label: "House cover title" }),
          sand: fields.text({ label: "House cover subtitle" }),
          cityLabel: fields.text({ label: "City version" }),
          houseLabel: fields.text({ label: "House version" }),
          current: fields.text({ label: "Current version" }),
          restore: fields.text({ label: "Restore action" }),
        },
      }),
      commerce: fields.object({
        label: "Shopping cart",
        showWhen: { field: "demo", equals: "commerce" },
        itemSchema: {
          currency: fields.text({ label: "Price format (use {n} for amount)" }),
          decrease: fields.text({ label: "Decrease quantity" }),
          increase: fields.text({ label: "Increase quantity" }),
          total: fields.text({ label: "Total" }),
          products: fields.repeater({
            label: "Products", minItems: 2, maxItems: 2,
            itemSchema: {
              image: fields.media({ label: "Product image" }),
              name: fields.text({ label: "Product" }),
              size: fields.text({ label: "Pack size" }),
              price: fields.number({ label: "Unit price" }),
            },
          }),
        },
      }),
      forms: fields.object({
        label: "Contact form",
        showWhen: { field: "demo", equals: "forms" },
        itemSchema: {
          topic: fields.text({ label: "Topic selector" }),
          test: fields.text({ label: "Message field label" }),
          message: fields.text({ label: "Message placeholder" }),
          send: fields.text({ label: "Submit action" }),
          again: fields.text({ label: "Reset action" }),
          receipt: fields.text({ label: "Confirmation" }),
          options: fields.repeater({
            label: "Sample messages", minItems: 2,
            itemSchema: {
              topic: fields.text({ label: "Topic" }),
              message: fields.textarea({ label: "Message" }),
            },
          }),
        },
      }),
      webhooks: fields.object({
        label: "Webhook",
        showWhen: { field: "demo", equals: "webhooks" },
        itemSchema: {
          method: fields.text({ label: "HTTP method" }),
          endpoint: fields.text({ label: "Endpoint" }),
          payloadKey: fields.text({ label: "Payload field" }),
          payloadValue: fields.text({ label: "Payload value" }),
          response: fields.text({ label: "Response status" }),
          ready: fields.text({ label: "Ready status" }),
          simulate: fields.text({ label: "Simulate action" }),
        },
      }),
      permissions: fields.object({
        label: "Team permissions",
        showWhen: { field: "demo", equals: "permissions" },
        itemSchema: {
          team: fields.text({ label: "Team selector" }),
          editorName: fields.text({ label: "Editor name" }),
          editor: fields.text({ label: "Editor role" }),
          publisherName: fields.text({ label: "Publisher name" }),
          publisher: fields.text({ label: "Publisher role" }),
          editLabel: fields.text({ label: "Edit permission" }),
          publishLabel: fields.text({ label: "Publish permission" }),
        },
      }),
      languages: fields.object({
        label: "Guide cover",
        showWhen: { field: "demo", equals: "languages" },
        itemSchema: {
          language: fields.text({ label: "Language selector" }),
          coverImage: fields.media({ label: "Cover image" }),
          guide: fields.text({ label: "Guide label" }),
          title: fields.text({ label: "Cover title" }),
          subtitle: fields.text({ label: "Cover subtitle" }),
        },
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
