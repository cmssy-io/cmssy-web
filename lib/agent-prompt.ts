import { fields } from "@cmssy/react";

export const agentPromptFields = {
  agentPromptLabel: fields.text({
    label: "Agent Prompt Label",
    placeholder: "e.g., Prompt for your coding agent",
  }),
  agentPrompt: fields.textarea({
    label: "Agent Prompt",
    helperText: "Shown under the lead as a code block with Copy. Leave empty to hide.",
  }),
};

export async function renderAgentPrompt(
  label: unknown,
  prompt: unknown,
): Promise<string> {
  const code = typeof prompt === "string" ? prompt.trim() : "";
  if (!code) return "";
  const { renderCodeBlockHtml } = await import("@/lib/code-block/render");
  return renderCodeBlockHtml({
    code,
    lang: "text",
    filename: typeof label === "string" && label.trim() ? label.trim() : "Prompt",
  });
}
