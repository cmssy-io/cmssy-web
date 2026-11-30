import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  articleHeadings,
  catalogueEntries,
  catalogueRows,
  cliCommands,
  cliMentions,
  codeBlockCount,
  dtsExports,
  envMentions,
  eventMentions,
  eventValuesFromTypes,
  headingCount,
  importMentions,
  localToolFactories,
  parityProblems,
  resolveTools,
  splitLlmsFull,
  splitSpecifier,
  stripRoot,
  toolMentions,
  toolsFromAiTools,
  typesEntry,
  untar,
} from "./docs-drift-lib.mjs";

function tarOf(entries) {
  const blocks = [];
  for (const [name, text] of entries) {
    const body = Buffer.from(text);
    const header = Buffer.alloc(512);
    header.write(name, 0);
    header.write(body.length.toString(8).padStart(11, "0"), 124);
    header.write("0", 156);
    blocks.push(header, body, Buffer.alloc((512 - (body.length % 512)) % 512));
  }
  blocks.push(Buffer.alloc(1024));
  return gzipSync(Buffer.concat(blocks));
}

const llms = [
  "---",
  'title: "Docs"',
  "url: https://www.cmssy.com/docs",
  "lang: en",
  "---",
  "",
  "# Docs",
  "",
  "---",
  'title: "Webhooks"',
  "url: https://www.cmssy.com/docs/api/webhooks",
  "lang: en",
  "---",
  "",
  "# Webhooks",
  "",
  "---",
  "",
  "Subscribe to `content.changed` and `form.created|updated|deleted`.",
  "",
].join("\n");

describe("untar", () => {
  it("reads files and strips the archive root", () => {
    const files = stripRoot(untar(tarOf([["repo-main/src/a.ts", "export const a = 1;\n"]])));
    expect(files.get("src/a.ts")).toBe("export const a = 1;\n");
  });
});

describe("splitLlmsFull", () => {
  it("splits on page frontmatter only, keeping horizontal rules in the body", () => {
    const pages = splitLlmsFull(llms);
    expect(pages.map((p) => p.path)).toEqual(["/docs", "/docs/api/webhooks"]);
    expect(pages[1].body).toContain("content.changed");
    expect(pages[1].startLine).toBe(13);
  });
});

describe("tool mentions", () => {
  it("takes inline snake_case spans that start with a known verb", () => {
    const md = "Call `get_page`, then `patch_block_content`. Not `layout_region` or `get_page()`.\n\n```ts\nget_other_thing\n```";
    expect(toolMentions(md, new Set(["get", "patch"])).map((m) => m.name)).toEqual(["get_page", "patch_block_content"]);
  });

  it("reads the generated catalogue rows", () => {
    expect(catalogueRows("- `add_block_to_page` (pages:edit): Add.\n- plain").map((r) => r.name)).toEqual(["add_block_to_page"]);
  });

  it("names every catalogue entry from ai-tools, local factories and the upload argument", () => {
    const server = `export function toolCatalogue(client, uploadTool) {
  return [
    // reads
    createGetSiteSetupTool(client),
    listPagesTool,
    uploadTool,
  ];
}`;
    const aiTools = toolsFromAiTools(
      new Map([
        ["dist/tools/list-pages.tool.js", 'export const listPagesTool = {\n    name: "list_pages",'],
        ["dist/tools/upload.tool.js", 'export const uploadMediaTool = {\n    name: "upload_media",'],
      ]),
    );
    const local = localToolFactories(
      new Map([["src/site-setup.ts", 'export function createGetSiteSetupTool(client) {\n  return {\n    name: "get_site_setup",']]),
    );
    expect(resolveTools(catalogueEntries(server), aiTools, local, ["uploadMediaTool"])).toEqual({
      names: ["get_site_setup", "list_pages", "upload_media"],
      unresolved: [],
    });
  });

  it("reports an entry it cannot name instead of dropping it", () => {
    expect(resolveTools(["mysteryTool"], new Map(), new Map()).unresolved).toEqual(["mysteryTool"]);
  });
});

describe("webhook events", () => {
  it("expands a|b|c shorthand and ignores wildcards", () => {
    const names = eventMentions(llms).map((m) => m.name);
    expect(names).toEqual(["content.changed", "form.created", "form.updated", "form.deleted"]);
    expect(eventMentions("`order.*` and `subject.ids`")).toEqual([]);
  });

  it("reads every *WebhookEventValues array", () => {
    const js = 'export const orderWebhookEventValues = [\n    "order.paid",\n    "order.created",\n];\nexport const jobWebhookEventValues = ["job.ended"];\nexport const returnStatusValues = ["requested"];';
    expect([...eventValuesFromTypes(js)].sort()).toEqual(["job.ended", "order.created", "order.paid"]);
  });
});

describe("env mentions", () => {
  it("finds CMSSY_* names with their line", () => {
    expect(envMentions("a\nSet `CMSSY_API_TOKEN` and CMSSY_ORG_SLUG.\nCMSSY__X")).toEqual([
      { name: "CMSSY_API_TOKEN", line: 2 },
      { name: "CMSSY_ORG_SLUG", line: 2 },
    ]);
  });
});

describe("CLI mentions", () => {
  it("finds commands in code, in every invocation form", () => {
    const md = [
      "Run `cmssy link` or `npx @cmssy/cli@latest sync-manifest --dry-run`.",
      "",
      "```bash",
      "$ npx -y @cmssy/cli init",
      "pnpm exec cmssy types --check && cmssy deploy",
      "claude mcp add --transport http cmssy https://api.cmssy.io/mcp",
      "```",
      "",
      "cmssy stores pages, and cmssy login screens are prose.",
    ].join("\n");
    expect(cliMentions(md).map((m) => m.name)).toEqual(["link", "sync-manifest", "init", "types", "deploy"]);
  });

  it("reads the commands the CLI dispatches", () => {
    expect([...cliCommands('if (command === "init") {}\nif (command === "sync-manifest") {}')]).toEqual(["init", "sync-manifest"]);
  });
});

describe("imports", () => {
  it("reads named imports from @cmssy packages in fences only", () => {
    const md = [
      'Prose: import { nope } from "@cmssy/core"',
      "",
      "```ts",
      "// app/page.tsx",
      'import { defineBlock, type BlockProps, fields as f } from "@cmssy/core";',
      'import { createCmssyRevalidateRoute } from "@cmssy/next/server";',
      'import { z } from "zod";',
      "```",
    ].join("\n");
    expect(importMentions(md).map((m) => `${m.specifier}:${m.name}:${m.line}`)).toEqual([
      "@cmssy/core:defineBlock:5",
      "@cmssy/core:BlockProps:5",
      "@cmssy/core:fields:5",
      "@cmssy/next/server:createCmssyRevalidateRoute:6",
    ]);
  });

  it("splits a specifier into package and subpath", () => {
    expect(splitSpecifier("@cmssy/next/server")).toEqual({ pkg: "@cmssy/next", subpath: "./server" });
    expect(splitSpecifier("@cmssy/core")).toEqual({ pkg: "@cmssy/core", subpath: "." });
  });

  it("picks the ESM declaration file of an export", () => {
    const manifest = {
      exports: {
        ".": { import: { types: "./dist/index.d.ts" }, require: { types: "./dist/index.d.cts" } },
        "./server": { types: "./dist/server.d.ts", default: "./dist/server.js" },
      },
    };
    expect(typesEntry(manifest, ".")).toBe("dist/index.d.ts");
    expect(typesEntry(manifest, "./server")).toBe("dist/server.d.ts");
    expect(typesEntry(manifest, "./missing")).toBeUndefined();
  });

  it("collects exports through aliases, declarations and relative export *", () => {
    const files = new Map([
      ["dist/index.d.ts", "export { a as CMSSY_TAG, b as Helper } from './chunk.js';\nexport declare function defineBlock(): void;\nexport * from './more.js';\nexport type { BlockProps };"],
      ["dist/more.d.ts", "export interface CmssyConfig {}\nexport declare const fields: {};"],
    ]);
    expect([...dtsExports(files, "dist/index.d.ts")].sort()).toEqual(["BlockProps", "CMSSY_TAG", "CmssyConfig", "Helper", "defineBlock", "fields"]);
  });
});

describe("locale parity", () => {
  const html = '<h2 id="required">R</h2><h3 class="x">Step</h3><h3 id="one">1</h3><figure class="cb not-prose" data-lang="ts"></figure>';

  it("reads heading ids, heading count and code blocks", () => {
    expect(articleHeadings(html)).toEqual(["h2#required", "h3#one"]);
    expect(headingCount(html)).toBe(3);
    expect(codeBlockCount(html)).toBe(1);
  });

  it("reports missing ids and a code block count that differs", () => {
    const en = { headings: ["h2#a", "h2#b"], headingCount: 2, fences: 2 };
    const pl = { headings: ["h2#a", "h2#c"], headingCount: 2, fences: 1 };
    expect(parityProblems("/docs/x", { en, pl, de: en })).toEqual([
      "/docs/x [pl] headings differ from en: missing h2#b; extra h2#c",
      "/docs/x [pl] has 1 code blocks, en has 2",
    ]);
  });

  it("reports the same ids in a different order", () => {
    const en = { headings: ["h2#a", "h2#b"], fences: 0 };
    expect(parityProblems("/docs/x", { en, fr: { headings: ["h2#b", "h2#a"], fences: 0 } })).toEqual([
      "/docs/x [fr] headings differ from en: same ids in a different order",
    ]);
  });
});
