import { defineBlock, fields } from "@cmssy/react";
import DocsImage from "./DocsImage";

export const docsImageProps = {
  src: fields.media({
    label: "Image",
    required: true,
    helperText: "For a clip this is the poster: the first frame, shown before it plays.",
  }),
  srcDark: fields.media({
    label: "Image (dark theme)",
    helperText: "Images only. A clip shows the Image as its poster in both themes.",
  }),
  videoMp4: fields.media({ label: "Clip (MP4)" }),
  videoWebm: fields.media({ label: "Clip (WebM)" }),
  alt: fields.text({ label: "Alt Text", required: true }),
  caption: fields.text({ label: "Caption" }),
  diagram: fields.textarea({
    label: "Diagram source (Mermaid)",
    helperText: "The source of a diagram image. Agents read it in the Markdown version.",
  }),
  closeLabel: fields.text({ label: "Close enlarged image" }),
  playLabel: fields.text({ label: "Play Button Label", placeholder: "e.g., Play" }),
  pauseLabel: fields.text({ label: "Pause Button Label", placeholder: "e.g., Pause" }),
  width: fields.select({
    label: "Width",
options: ["small", "medium", "large", "full"],
    tab: "style",
  }),
  border: fields.boolean({
    label: "Show Border",
tab: "style",
  }),
  rounded: fields.boolean({
    label: "Rounded Corners",
tab: "style",
  }),
  shadow: fields.boolean({
    label: "Shadow",
tab: "style",
  }),
  zoomable: fields.boolean({ label: "Click to Zoom" }),
};

export const docsImageBlock = defineBlock({
  type: "docs-image",
  category: "Docs",
  label: "Docs Image",
  description: "Captioned image or figure for documentation content.",
  component: DocsImage,
  props: docsImageProps,
});
