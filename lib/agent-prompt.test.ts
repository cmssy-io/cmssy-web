import { describe, expect, it } from "vitest";
import { renderAgentPrompt } from "./agent-prompt";

describe("renderAgentPrompt", () => {
  it("renders the prompt as a labelled code block with Copy", async () => {
    const html = await renderAgentPrompt("Prompt for your agent", "Set up cmssy.\nThen run it.");
    expect(html).toContain('<span class="cb-file">Prompt for your agent</span>');
    expect(html).toContain("data-cb-copy");
    expect(html).toContain('data-lang="text"');
  });

  it("renders nothing without a prompt", async () => {
    expect(await renderAgentPrompt("Label", "  ")).toBe("");
    expect(await renderAgentPrompt("Label", undefined)).toBe("");
  });
});
