import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { handledDocsBlocks } from "./blocks";
import { docsSlugFromParams, pageToMarkdown } from "./index";

const options = {
  base: "https://www.cmssy.com",
  locale: "en",
  fallbackLocale: "en",
};

const page = (type: string, content: Record<string, unknown>) =>
  pageToMarkdown(
    {
      title: "Page",
      url: "https://www.cmssy.com/docs/page",
      blocks: [{ type, content: { en: content } }],
    },
    options,
  );

describe("pageToMarkdown", () => {
  it("takes the H1 from the rendered title and drops its repeat", () => {
    const out = page("docs-steps", { heading: "Quickstart", steps: [] });
    expect(out).toContain("\n# Quickstart\n");
    expect(out).not.toContain("## Quickstart");
  });

  it("strips the title only from the block that gave it", () => {
    const out = pageToMarkdown(
      {
        title: "Page",
        url: "https://www.cmssy.com/docs/page",
        blocks: [
          { type: "docs-callout", content: { en: { type: "note", content: "<h2>Quickstart</h2><p>x</p>" } } },
          { type: "docs-article", content: { en: { title: "Quickstart", content: "<p>a</p>" } } },
        ],
      },
      { base: "https://www.cmssy.com", locale: "en", fallbackLocale: "en" },
    );
    expect(out).toContain("\n# Quickstart\n");
    expect(out).toContain("> ## Quickstart");
    expect(out.match(/^## Quickstart$/gm)).toBeNull();
  });

  it("takes the H1 from the locale the twin renders", () => {
    const out = pageToMarkdown(
      {
        title: "Page",
        url: "https://www.cmssy.com/zh-Hans/docs/page",
        blocks: [{ type: "docs-steps", content: { en: { heading: "Quickstart" }, "zh-Hans": { heading: "快速开始" } } }],
      },
      { base: "https://www.cmssy.com", locale: "zh-Hans", fallbackLocale: "en" },
    );
    expect(out).toContain("\n# 快速开始\n");
    expect(out).not.toContain("## 快速开始");
  });

  it("folds the default locale under a partial reader locale", () => {
    const out = pageToMarkdown(
      {
        title: "Page",
        url: "https://www.cmssy.com/pl/docs/page",
        blocks: [{ type: "docs-steps", content: { en: { heading: "Quickstart" }, pl: { description: "Opis" } } }],
      },
      { base: "https://www.cmssy.com", locale: "pl", fallbackLocale: "en" },
    );
    expect(out).toContain("\n# Quickstart\n");
    expect(out).not.toContain("## Quickstart");
    expect(out).toContain("Opis");
  });

  it("keeps a later docs-article title as h2", () => {
    const out = pageToMarkdown(
      {
        title: "Page",
        url: "https://www.cmssy.com/docs/page",
        blocks: [
          { type: "docs-article", content: { en: { title: "First", content: "<p>a</p>" } } },
          { type: "docs-article", content: { en: { title: "Second", content: "<p>b</p>" } } },
        ],
      },
      { base: "https://www.cmssy.com", locale: "en", fallbackLocale: "en" },
    );
    expect(out).toContain("\n# First\n");
    expect(out).toContain("## Second");
  });

  it("opens with front matter an agent can read", () => {
    const out = pageToMarkdown(
      {
        title: 'Say "hi"',
        description: "Short.",
        url: "https://s.com/docs/x",
        lastUpdated: "2026-11-03",
        blocks: [],
      },
      options,
    );
    expect(out).toContain('title: "Say \\"hi\\""');
    expect(out).toContain("last_updated: 2026-11-03");
    expect(out).toContain('\n# Say "hi"\n');
  });

  it("numbers steps and quotes a callout", () => {
    expect(
      page("docs-steps", { steps: [{ title: "Go", content: "<p>Now</p>" }] }),
    ).toContain("### 1. Go\n\nNow");
    expect(
      page("docs-callout", { type: "tip", title: "T", content: "<p>B</p>" }),
    ).toContain("> **TIP: T**\n> \n> B");
  });

  it("keeps a link's description", () => {
    expect(
      page("docs-card-grid", {
        cards: [{ title: "MCP", url: "/docs/api/mcp", description: "Connect." }],
      }),
    ).toContain("- [MCP](https://www.cmssy.com/docs/api/mcp.md): Connect.");
  });

  it("falls back to the default language", () => {
    const out = pageToMarkdown(
      {
        title: "P",
        url: "u",
        blocks: [{ type: "docs-article", content: { en: { content: "<p>Hello</p>" } } }],
      },
      { ...options, locale: "pl" },
    );
    expect(out).toContain("Hello");
  });

  it("drops navigation and hands an unknown block to the fallback", () => {
    expect(page("docs-sidebar", { title: "Nav" })).not.toContain("Nav");
    const out = pageToMarkdown(
      { title: "P", url: "u", blocks: [{ type: "new-one", content: { en: { a: 1 } } }] },
      { ...options, fallback: (type) => `from ${type}` },
    );
    expect(out).toContain("from new-one");
  });

  it("drops the areas block and groups hero commands by tab and runner", () => {
    expect(page("docs-areas", { heading: "Areas" }).split("# Areas\n")[1].trim()).toBe("");
    const out = page("docs-hero", {
      heading: "Docs",
      commands: [
        { tab: "For you", runner: "npx", command: "npx x init" },
        { tab: "For you", runner: "pnpm", command: "pnpm dlx x init" },
        {
          tab: "For agents",
          command: "claude mcp add x",
          note: "Needs the CLI.",
          noteLabel: "Install it",
          noteUrl: "/docs/cli",
        },
      ],
    });
    expect(out).toContain(
      "### For you\n\n#### npx\n\n```bash\nnpx x init\n```\n\n#### pnpm\n\n```bash\npnpm dlx x init\n```",
    );
    expect(out).toContain(
      "### For agents\n\n```bash\nclaude mcp add x\n```\n\nNeeds the CLI. [Install it](https://www.cmssy.com/docs/cli.md)",
    );
  });

  it("puts the agent prompt under the lead", () => {
    const out = page("docs-steps", {
      heading: "Quickstart",
      description: "Lead.",
      agentPromptLabel: "Prompt for your agent",
      agentPrompt: "Set up cmssy here.",
      steps: [{ title: "Install", content: "<p>x</p>" }],
    });
    expect(out).toContain("Lead.\n\nPrompt for your agent\n\n```text\nSet up cmssy here.\n```\n\n### 1. Install");
  });

  it("drops the quick links section when it has no links, as the page does", () => {
    expect(page("docs-hero", { description: "Lead.", quickLinksHeading: "Learn the model" })).not.toContain(
      "Learn the model",
    );
  });

  it("gives an image its clip link and diagram source", () => {
    const out = page("docs-image", {
      src: { url: "/poster.png" },
      videoMp4: { url: "/clip.mp4" },
      alt: "The editor publishing a page",
      diagram: "graph LR\n  A --> B",
    });
    expect(out).toContain("![The editor publishing a page](https://www.cmssy.com/poster.png)");
    expect(out).toContain("[The editor publishing a page](https://www.cmssy.com/clip.mp4)");
    expect(out).toContain("```mermaid\ngraph LR\n  A --> B\n```");
  });

  it("names the language in the frontmatter", () => {
    expect(page("docs-article", { title: "A" })).toMatch(/^url: .*\nlang: en\n/m);
  });

  it("lists MCP tools by name", () => {
    expect(
      page("docs-tool-catalogue", {
        title: "Tools",
        noPermissionLabel: "none",
        tools: [
          { name: "z_tool", permission: "a:b", description: "Z." },
          { name: "a_tool", description: "A." },
        ],
      }),
    ).toContain("- `a_tool` (none): A.\n- `z_tool` (a:b): Z.");
  });
});

describe("docs blocks", () => {
  it("every docs block has a decided Markdown form", () => {
    const docsBlocks = readdirSync("blocks").filter((name) => name.startsWith("docs-"));
    expect(docsBlocks.filter((name) => !handledDocsBlocks.has(name))).toEqual([]);
  });
});

describe("docsSlugFromParams", () => {
  it("handles the root, segments and one encoded segment", () => {
    expect(docsSlugFromParams(undefined)).toBe("/docs");
    expect(docsSlugFromParams(["start", "env"])).toBe("/docs/start/env");
    expect(docsSlugFromParams(["start%2Fenv"])).toBe("/docs/start/env");
  });

  it("answers null, not a throw, to a malformed segment", () => {
    expect(docsSlugFromParams(["%E0%A4%A"])).toBeNull();
  });
});
