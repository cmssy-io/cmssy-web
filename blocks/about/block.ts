import { defineBlock, fields } from "@cmssy/react";
import About from "./About";

export const aboutProps = {
  presentation: fields.select({
    label: "About layout",
    options: ["Classic", "Story", "History", "Principles"],
  }),
  story: fields.object({
    label: "Brand illustration",
    showWhen: { field: "presentation", equals: "Story" },
    itemSchema: {
      drawing: fields.text({ label: "Construction view" }),
      mark: fields.text({ label: "Finished mark" }),
      replay: fields.text({ label: "Replay animation" }),
      action: fields.text({ label: "Story link" }),
      url: fields.link({ label: "Story destination" }),
    },
  }),
  history: fields.object({
    label: "Release timeline",
    showWhen: { field: "presentation", equals: "History" },
    itemSchema: {
      anchor: fields.text({ label: "Section ID" }),
      action: fields.text({ label: "Full changelog link" }),
      url: fields.link({ label: "Changelog destination" }),
      releases: fields.repeater({
        label: "Milestones",
        itemSchema: {
          version: fields.text({ label: "Version" }),
          date: fields.text({ label: "Date" }),
          title: fields.text({ label: "Milestone" }),
          description: fields.textarea({ label: "Story" }),
          scene: fields.select({
            label: "Animated illustration",
            options: ["blocks", "assistant", "headless", "remote", "records"],
          }),
          detail: fields.text({ label: "Technical note" }),
        },
      }),
    },
  }),
  fig: fields.text({ label: "Figure number" }),
  process: fields.boolean({ label: "Project timeline" }),
  team: fields.object({
    label: "Team note and recording",
    showWhen: { field: "presentation", equals: "Principles" },
    itemSchema: {
      signature: fields.text({ label: "Signed by" }),
      caption: fields.text({ label: "Recording caption" }),
      video: fields.media({ label: "MP4 recording" }),
      poster: fields.media({ label: "Video poster" }),
      play: fields.text({ label: "Play" }),
      pause: fields.text({ label: "Pause" }),
      fullscreen: fields.text({ label: "Fullscreen" }),
      exit: fields.text({ label: "Exit fullscreen" }),
    },
  }),
  badgeText: fields.text({ label: "Badge Text" }),
  heading: fields.text({
    label: "Heading",
    defaultValue: "Building the Future of",
    required: true,
  }),
  headingHighlight: fields.text({
    label: "Heading Highlight",
  }),
  subtitle: fields.textarea({
    label: "Subtitle",
  }),
  missionHeading: fields.text({
    label: "Mission Heading",
  }),
  missionText: fields.textarea({
    label: "Mission Text",
  }),
  valuesHeading: fields.text({
    label: "Values Heading",
  }),
  values: fields.repeater({
    label: "Values",
    itemSchema: {
      icon: fields.select({
        label: "Icon",
options: [
          "sparkles",
          "heart",
          "users",
          "zap",
          "globe",
          "code",
          "shield",
          "rocket",
        ],
      }),
      link: fields.link({ label: "Learn more" }),
      title: fields.text({ label: "Title", required: true }),
      description: fields.textarea({ label: "Description" }),
    },
  }),
  techStackHeading: fields.text({
    label: "Tech Stack Heading",
  }),
  showTechStack: fields.boolean({
    label: "Show Tech Stack",
  }),
  techStack: fields.repeater({
    label: "Technologies",
    itemSchema: {
      name: fields.text({ label: "Name", required: true }),
      category: fields.text({ label: "Category" }),
    },
  }),
};

export const aboutBlock = defineBlock({
  type: "about",
  category: "Marketing",
  label: "About",
  description:
    "Company or team story section introducing who you are; mid-page on an about or home page.",
  component: About,
  props: aboutProps,
});
