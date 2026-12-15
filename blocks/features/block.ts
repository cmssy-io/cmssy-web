import { defineBlock, fields } from "@cmssy/react";
import Features from "./Features";

export const featuresProps = {
  exampleCity: fields.text({ label: "Demo: city", localized: true }),
  exampleSky: fields.text({ label: "Demo: sky", localized: true }),
  exampleHouse: fields.text({ label: "Demo: house", localized: true }),
  exampleSand: fields.text({ label: "Demo: sand", localized: true }),
  exampleCurrent: fields.text({ label: "Demo: current", localized: true }),
  exampleCityLabel: fields.text({ label: "Demo: city label", localized: true }),
  exampleHouseLabel: fields.text({ label: "Demo: house label", localized: true }),
  exampleRestore: fields.text({ label: "Demo: restore", localized: true }),
  exampleNames: fields.textarea({ label: "Demo: names (2 lines)", localized: true }),
  exampleDecrease: fields.text({ label: "Demo: decrease", localized: true }),
  exampleIncrease: fields.text({ label: "Demo: increase", localized: true }),
  exampleTotal: fields.text({ label: "Demo: total", localized: true }),
  exampleTopics: fields.textarea({ label: "Demo: topics (3 lines)", localized: true }),
  exampleSuggestions: fields.textarea({ label: "Demo: suggestions (3 lines)", localized: true }),
  exampleReceipt: fields.text({ label: "Demo: receipt", localized: true }),
  exampleTopic: fields.text({ label: "Demo: topic", localized: true }),
  exampleTest: fields.text({ label: "Demo: test", localized: true }),
  exampleMessage: fields.text({ label: "Demo: message", localized: true }),
  exampleAgain: fields.text({ label: "Demo: again", localized: true }),
  exampleSend: fields.text({ label: "Demo: send", localized: true }),
  exampleReady: fields.text({ label: "Demo: ready", localized: true }),
  exampleSimulate: fields.text({ label: "Demo: simulate", localized: true }),
  exampleEditor: fields.text({ label: "Demo: editor", localized: true }),
  examplePublisher: fields.text({ label: "Demo: publisher", localized: true }),
  exampleRights: fields.textarea({ label: "Demo: rights (2 lines)", localized: true }),
  exampleTeam: fields.text({ label: "Demo: team", localized: true }),
  exampleLanguage: fields.text({ label: "Demo: language", localized: true }),
  exampleProductPrices: fields.textarea({ label: "Demo: product prices (2 lines)", localized: true }),
  exampleSizes: fields.textarea({ label: "Demo: sizes (2 lines)", localized: true }),
  exampleCurrency: fields.text({ label: "Currency format (use {n} for amount)", localized: true }),
  examplePeople: fields.textarea({ label: "Demo: people (2 lines)", localized: true }),
  exampleMagazine: fields.text({ label: "Demo: magazine", localized: true }),
  travelExamples: fields.repeater({label:"Demo: language previews",localized:true,itemSchema:{
    code: fields.text({label:"Language code"}),guide: fields.text({label:"Guide"}),title: fields.text({label:"Title"}),subtitle: fields.text({label:"Subtitle"}),
  }}),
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
        label: "Interactive example",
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
