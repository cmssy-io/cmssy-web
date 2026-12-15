import { defineBlock, fields } from "@cmssy/react";
import AiDifferentiator from "./AiDifferentiator";

export const aiDifferentiatorProps = {
  demoNote: fields.text({ label: "Demo note", localized: true }),
  demoPrompt: fields.textarea({ label: "Demo prompt", localized: true }),
  demoSteps: fields.textarea({ label: "Demo steps (3 lines)", localized: true }),
  demoReady: fields.text({ label: "Demo ready", localized: true }),
  demoTyping: fields.text({ label: "Demo typing", localized: true }),
  demoRunning: fields.text({ label: "Demo running", localized: true }),
  demoWaiting: fields.text({ label: "Demo waiting", localized: true }),
  demoViews: fields.textarea({ label: "Demo views (2 lines)", localized: true }),
  demoCompare: fields.text({ label: "Demo compare", localized: true }),
  demoPreview: fields.text({ label: "Demo preview", localized: true }),
  demoControls: fields.textarea({ label: "Demo controls (3 lines)", localized: true }),
  demoLabel: fields.text({ label: "Demo label", localized: true }),
  demoHeadlines: fields.textarea({ label: "Demo headlines (2 lines)", localized: true }),
  demoDescriptions: fields.textarea({ label: "Demo descriptions (2 lines)", localized: true }),
  demoActions: fields.textarea({ label: "Demo actions (2 lines)", localized: true }),
  demoNav: fields.textarea({ label: "Demo nav (3 lines)", localized: true }),
  demoViewsLabel: fields.textarea({ label: "Demo views label (2 lines)", localized: true }),
  demoDays: fields.textarea({ label: "Demo days (5 lines)", localized: true }),
  demoTasks: fields.textarea({ label: "Demo tasks (4 lines)", localized: true }),
  demoColumns: fields.textarea({ label: "Demo columns (3 lines)", localized: true }),
  demoBrand: fields.text({ label: "Demo brand", localized: true }),
  demoWorkspace: fields.text({ label: "Demo workspace", localized: true }),
  demoMembers: fields.textarea({ label: "Demo members (3 lines)", localized: true }),
  demoAssistant: fields.text({ label: "Demo assistant", localized: true }),
  demoServer: fields.text({ label: "Demo server", localized: true }),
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
  bullets: fields.repeater({
    label: "Bullets",
    itemSchema: {
      strong: fields.text({ label: "Bold Lead", required: true }),
      rest: fields.text({ label: "Rest of Sentence" }),
    },
  }),
  linkLabel: fields.text({
    label: "Link Label",
  }),
  linkUrl: fields.text({ label: "Link URL" }),
  ardelDemo: fields.boolean({ label: "Show interactive SaaS demo" }),
  chatUser: fields.text({
    label: "Chat: User Message",
  }),
  chatReply: fields.text({
    label: "Chat: Assistant Reply",
  }),
  chatTools: fields.repeater({
    label: "Chat: Tool Calls",
    itemSchema: {
      call: fields.text({ label: "Tool Call", required: true }),
    },
  }),
  chatBadge: fields.text({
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
