import { defineBlock, fields } from "@cmssy/react";
import DocsSteps from "./DocsSteps";
import { agentPromptFields, renderAgentPrompt } from "@/lib/agent-prompt";

export type DocsStepsData = { stepsHtml: string[]; promptHtml: string };

export const docsStepsProps = {
  "heading": fields.text({ label: "Heading" }),
  "description": fields.textarea({ label: "Description" }),
  ...agentPromptFields,
  "steps": fields.repeater({ label: "Steps", itemSchema: {
    "title": fields.text({ label: "Step Title", required: true }),
    "content": fields.richText({ label: "Step Content" })
  } }),
  "showNumbers": fields.boolean({ label: "Show Step Numbers" }),
  "connectorStyle": fields.select({ label: "Connector Style", options: ["line","dashed","dots"] })
};

export const docsStepsBlock = defineBlock({
  type: "docs-steps",
  category: "Docs",
  label: "Docs Steps",
  description: "Numbered step-by-step guide; for tutorials and how-to documentation.",
  component: DocsSteps,
  loader: async ({ content }): Promise<DocsStepsData> => {
    const steps = Array.isArray(content.steps) ? content.steps : [];
    const { highlightRichTextCode } = await import("@/lib/highlight-html");
    const stepsHtml = await Promise.all(
      steps.map((step) => {
        const raw =
          step && typeof (step as { content?: unknown }).content === "string"
            ? (step as { content: string }).content
            : "";
        return highlightRichTextCode(raw);
      }),
    );
    const promptHtml = await renderAgentPrompt(content.agentPromptLabel, content.agentPrompt);
    return { stepsHtml, promptHtml };
  },
  props: docsStepsProps,
});
