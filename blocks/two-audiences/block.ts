import { defineBlock, fields } from "@cmssy/react";
import TwoAudiences from "./TwoAudiences";

export const twoAudiencesProps = {
  fig: fields.text({ label: "Fig Number" }),
  eyebrow: fields.text({
    label: "Eyebrow",
  }),
  heading: fields.text({
    label: "Heading",
    defaultValue:
      "Business teams manage content. Developers own the frontend.",
    required: true,
  }),
  description: fields.textarea({
    label: "Description",
  }),
  editorPoster: fields.media({ label: "Editor screenshot or video poster" }),
  editorVideo: fields.media({ label: "Editor recording (MP4)" }),
  cards: fields.repeater({
    label: "Cards",
    itemSchema: {
      kicker: fields.text({ label: "Kicker", required: true }),
      title: fields.text({ label: "Title", required: true }),
      description: fields.textarea({ label: "Description", required: true }),
      code: fields.textarea({
        label: "Code Snippet",
        placeholder: "Optional - opens the developer view",
      }),
      codeLabel: fields.text({
        label: "Code Panel Label",
      }),
      wireframeCaption: fields.text({
        label: "Editor caption",
      }),
      dark: fields.boolean({ label: "Dark Card" }),
    },
  }),
  controlView: fields.text({ label: "Audience selector", localized: true }),
  controlFullscreen: fields.text({ label: "Control fullscreen", localized: true }),
  controlExit: fields.text({ label: "Control exit", localized: true }),
  controlPlay: fields.text({ label: "Control play", localized: true }),
  controlPause: fields.text({ label: "Control pause", localized: true }),
};

export const twoAudiencesBlock = defineBlock({
  type: "two-audiences",
  category: "Marketing",
  label: "Two Audiences",
  description:
    "Editor screenshot or recording alongside the developer integration.",
  component: TwoAudiences,
  props: twoAudiencesProps,
});
