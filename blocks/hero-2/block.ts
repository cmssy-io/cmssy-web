import { defineBlock, fields } from "@cmssy/react";
import HeroTwo from "./HeroTwo";

export const heroTwoProps = {
  headlineLead: fields.text({ label: "Heading", required: true }),
  headlineAccent: fields.text({ label: "Heading middle" }),
  headlineTail: fields.text({ label: "Heading end" }),
  alternateEnding: fields.text({
    label: "Alternate heading ending (after the lead)",
  }),
  subheading: fields.textarea({ label: "Subheading" }),
  primaryButtonText: fields.text({ label: "Primary button" }),
  primaryButtonUrl: fields.link({ label: "Primary URL" }),
  secondaryButtonText: fields.text({ label: "Secondary button" }),
  secondaryButtonUrl: fields.link({ label: "Secondary URL" }),
  trustNote: fields.text({ label: "Trust line" }),
  editLabel: fields.text({ label: "Demo heading field label" }),
  buttonLabel: fields.text({ label: "Demo button field label" }),
  homeLabel: fields.text({ label: "Home label", localized: true }),
  resetLabel: fields.text({ label: "Reset label", localized: true }),
  pauseLabel: fields.text({ label: "Pause label", localized: true }),
  resumeLabel: fields.text({ label: "Resume label", localized: true }),
  responseLabel: fields.text({ label: "API panel label", localized: true }),
  demoLabel: fields.text({ label: "Demo label", localized: true }),
};

export const heroTwoBlock = defineBlock({
  type: "hero-2",
  category: "Marketing",
  label: "Hero 2",
  description: "Edit this hero locally and see the same changes in the page and JSON preview.",
  component: HeroTwo,
  props: heroTwoProps,
});
