import { defineBlock, fields } from "@cmssy/react";
import NotFound from "./NotFound";

export const notFoundProps = {
    heading: fields.text({
      label: "Heading",
      placeholder: "e.g., 404, Oops!, Lost?",
    }),
    title: fields.text({ label: "Title" }),
    description: fields.textarea({
      label: "Description",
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
    linksLabel: fields.text({ label: "Navigation label" }),
    links: fields.repeater({
      label: "Useful destinations",
      itemSchema: {
        title: fields.text({ label: "Title", required: true }),
        description: fields.text({ label: "Description" }),
        icon: fields.select({ label: "Icon", options: ["docs", "demos", "help"] }),
        url: fields.link({ label: "Destination", required: true }),
      },
    }),
};

export const notFoundBlock = defineBlock({
  type: "not-found",
  category: "Content",
  label: "404 Not Found",
  description: "404 error content; for a not-found page.",
  component: NotFound,
  props: notFoundProps,
});
