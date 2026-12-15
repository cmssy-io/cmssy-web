import { defineBlock, fields } from "@cmssy/react";
import Changelog from "./Changelog";

export const changelogProps = {
    "badge": fields.text({ label: "Badge Text" }),
    "heading": fields.text({ label: "Heading" }),
    "headingHighlight": fields.text({ label: "Heading Highlight" }),
    "description": fields.textarea({ label: "Description" }),
    allLabel: fields.text({ label: "All releases filter" }),
    latestLabel: fields.text({ label: "Latest release" }),
    searchLabel: fields.text({ label: "Search placeholder" }),
    resetLabel: fields.text({ label: "Clear filters" }),
    emptyLabel: fields.text({ label: "No matches" }),
    chartLabel: fields.text({ label: "Chart caption" }),
    linkLabel: fields.text({ label: "Release permalink" }),
    recordDemo: fields.object({
      label: "Live record preview",
      itemSchema: {
        version: fields.text({ label: "Attach to version" }),
        preview: fields.text({ label: "Cover label" }),
        record: fields.text({ label: "Record type" }),
        field: fields.text({ label: "Field label" }),
        before: fields.text({ label: "Initial title" }),
        after: fields.text({ label: "Updated title" }),
        replay: fields.text({ label: "Replay button" }),
      },
    }),
    "entries": fields.repeater({ label: "Changelog Entries", itemSchema: {
      "version": fields.text({ label: "Version", required: true }),
      "date": fields.text({ label: "Date", required: true }),
      "title": fields.text({ label: "Title", required: true }),
      "type": fields.select({ label: "Type", options: ["feature","improvement","bugfix"] }),
      "changes": fields.repeater({ label: "Changes", itemSchema: {
        "text": fields.text({ label: "Change Description", required: true }),
        "link": fields.link({ label: "Docs Link" })
      } })
    } }),
    "featureLabel": fields.text({ label: "New Feature Label" }),
    "improvementLabel": fields.text({ label: "Improvement Label" }),
    "bugfixLabel": fields.text({ label: "Bug Fix Label" }),
    "showSubscribe": fields.boolean({ label: "Show Subscribe CTA" }),
    "subscribeText": fields.text({ label: "Subscribe Text" }),
    "subscribeButtonText": fields.text({ label: "Subscribe Button Text" }),
    "subscribeButtonUrl": fields.link({ label: "Subscribe Button URL" })
};

export const changelogBlock = defineBlock({
  type: "changelog",
  category: "Marketing",
  label: "Changelog",
  description: "Chronological list of product updates and releases; for a changelog or updates page.",
  component: Changelog,
  props: changelogProps,
});
