import { defineBlock, fields } from "@cmssy/react";
import AiDifferentiator from "./AiDifferentiator";

const INTERACTIVE = { field: "variant", equals: "Interactive" };
const CONVERSATION = { field: "variant", notEquals: "Interactive" };

export const aiDifferentiatorProps = {
  fig: fields.text({ label: "Fig Number" }),
  eyebrow: fields.text({
    label: "Eyebrow",
  }),
  heading: fields.text({
    label: "Heading",
    defaultValue: "AI that edits your content. Never code you paste.",
    required: true,
  }),
  description: fields.textarea({
    label: "Description",
  }),
  linkLabel: fields.text({
    label: "Link Label",
  }),
  linkUrl: fields.text({ label: "Link URL" }),
  variant: fields.select({
    label: "Preview", options: ["Conversation", "Interactive"], localized: true,
  }),
  assistant: fields.object({
    label: "Assistant conversation",
    showWhen: INTERACTIVE,
    itemSchema: {
      prompt: fields.textarea({ label: "Prompt" }),
      assistant: fields.text({ label: "Assistant name" }),
      server: fields.text({ label: "Server name" }),
      read: fields.text({ label: "Read page" }),
      inspect: fields.text({ label: "Inspect schema" }),
      update: fields.text({ label: "Update block" }),
      ready: fields.text({ label: "Draft ready" }),
      typing: fields.text({ label: "Typing" }),
      running: fields.text({ label: "Running" }),
      waiting: fields.text({ label: "Paused" }),
    },
  }),
  controls: fields.object({
    label: "Playback and labels",
    showWhen: INTERACTIVE,
    itemSchema: {
      label: fields.text({ label: "Demo label" }),
      play: fields.text({ label: "Play" }),
      pause: fields.text({ label: "Pause" }),
      replay: fields.text({ label: "Replay" }),
      compare: fields.text({ label: "Compare versions" }),
      preview: fields.text({ label: "Site preview" }),
      note: fields.text({ label: "Note below demo" }),
    },
  }),
  site: fields.object({
    label: "Sample workspace",
    showWhen: INTERACTIVE,
    itemSchema: {
      brand: fields.text({ label: "Brand" }),
      workspace: fields.text({ label: "Workspace" }),
      product: fields.text({ label: "Product link" }),
      pricing: fields.text({ label: "Pricing link" }),
      login: fields.text({ label: "Login link" }),
      members: fields.textarea({ label: "Member initials (3 lines)" }),
      days: fields.textarea({ label: "Weekday labels (5 lines)" }),
      tasks: fields.textarea({ label: "Tasks (4 lines)" }),
      columns: fields.textarea({ label: "Board columns (3 lines)" }),
    },
  }),
  published: fields.object({
    label: "Published version",
    showWhen: INTERACTIVE,
    itemSchema: {
      view: fields.text({ label: "Tab" }),
      headline: fields.text({ label: "Headline" }),
      description: fields.textarea({ label: "Description" }),
      action: fields.text({ label: "Button" }),
      viewLabel: fields.text({ label: "Board name" }),
    },
  }),
  draft: fields.object({
    label: "Draft version",
    showWhen: INTERACTIVE,
    itemSchema: {
      view: fields.text({ label: "Tab" }),
      headline: fields.text({ label: "Headline" }),
      description: fields.textarea({ label: "Description" }),
      action: fields.text({ label: "Button" }),
      viewLabel: fields.text({ label: "Timeline name" }),
    },
  }),
  bullets: fields.repeater({
    showWhen: CONVERSATION,
    label: "Bullets",
    itemSchema: {
      strong: fields.text({ label: "Bold Lead", required: true }),
      rest: fields.text({ label: "Rest of Sentence" }),
    },
  }),
  chatUser: fields.text({
    showWhen: CONVERSATION,
    label: "Chat: User Message",
  }),
  chatReply: fields.text({
    showWhen: CONVERSATION,
    label: "Chat: Assistant Reply",
  }),
  chatTools: fields.repeater({
    showWhen: CONVERSATION,
    label: "Chat: Tool Calls",
    itemSchema: {
      call: fields.text({ label: "Tool Call", required: true }),
    },
  }),
  chatBadge: fields.text({
    showWhen: CONVERSATION,
    label: "Chat: Badge",
  }),
};

export const aiDifferentiatorBlock = defineBlock({
  type: "ai-differentiator",
  category: "Marketing",
  label: "AI Differentiator",
  description:
    "Interactive SaaS draft comparison or a custom MCP conversation.",
  component: AiDifferentiator,
  props: aiDifferentiatorProps,
});
