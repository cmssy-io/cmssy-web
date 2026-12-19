import { defineBlock, fields } from "@cmssy/react";
import TechTicker from "./TechTicker";

export const techTickerProps = {
  items: fields.repeater({
    label: "Items",
    itemSchema: {
      logo: fields.media({ label: "Logo (transparent background)" }),
      label: fields.text({ label: "Label", required: true }),
    },
  }),
  pauseLabel: fields.text({ label: "Pause scrolling label", localized: true }),
  resumeLabel: fields.text({ label: "Resume scrolling label", localized: true }),
  ariaLabel: fields.text({
    label: "Aria Label",
    placeholder: "Technologies we work with",
  }),
};

export const techTickerBlock = defineBlock({
  type: "tech-ticker",
  category: "Marketing",
  label: "Tech Ticker",
  description:
    "Technology logos and names with optional scrolling and playback controls.",
  component: TechTicker,
  props: techTickerProps,
});
