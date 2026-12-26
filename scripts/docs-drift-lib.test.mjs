import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  LOCALES,
  articleHeadings,
  boldEntries,
  boldTexts,
  codeLiterals,
  decodeEntities,
  factProblems,
  fallbackUnits,
  flattenMessages,
  labelProblems,
  labelSegments,
  lineOf,
  localeFactProblems,
  numberSequence,
  looksTranslatable,
  parseStated,
  resolveSource,
  textUnits,
  catalogueArgs,
  codeOf,
  declaredProperties,
  enumValues,
  eventGroups,
  HttpError,
  isNotOnNpm,
  npmMetadataUrl,
  registeredConstants,
  snippetsOf,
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

  it("does not let an odd horizontal rule in a page swallow the next page", () => {
    const text = [
      "---",
      'title: "A"',
      "url: https://www.cmssy.com/docs/a",
      "---",
      "",
      "# A",
      "",
      "---",
      "",
      "Text after a rule.",
      "",
      "---",
      'title: "B"',
      "url: https://www.cmssy.com/docs/b",
      "---",
      "",
      "# B",
      "",
      "---",
      'title: "C"',
      "url: https://www.cmssy.com/docs/c",
      "---",
      "",
      "# C",
    ].join("\n");
    const pages = splitLlmsFull(text);
    expect(pages.map((p) => p.path)).toEqual(["/docs/a", "/docs/b", "/docs/c"]);
    expect(pages[0].body).toContain("Text after a rule.");
    expect(pages[0].body).not.toContain("# B");
  });

  it("fails when a page frontmatter cannot be read", () => {
    expect(() => splitLlmsFull("---\nurl: https://www.cmssy.com/docs/a\nnot a key line\n---\n")).toThrow(/1 url: lines but 0/);
  });
});

describe("codeOf", () => {
  it("separates fences, inline code and prose with line numbers", () => {
    const md = ["Use `get_page` here.", "", "```ts", "const a = `x`;", "```", "", "~~~bash", "cmssy link", "~~~", "After `b`."].join("\n");
    const { fences, inline, prose } = codeOf(md);
    expect(fences.map((f) => [f.lang, f.line, f.text])).toEqual([
      ["ts", 3, "const a = `x`;"],
      ["bash", 7, "cmssy link"],
    ]);
    expect(inline).toEqual([
      { text: "get_page", line: 1 },
      { text: "b", line: 10 },
    ]);
    expect(prose.map((p) => p.line)).toEqual([1, 2, 6, 10]);
    expect(snippetsOf(md).map((s) => s.text)).toEqual(["get_page", "b", "const a = `x`;", "cmssy link"]);
  });

  it("keeps an unclosed fence as code", () => {
    expect(codeOf("```bash\ncmssy init").fences[0].text).toBe("cmssy init");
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
      aiTools,
    );
    expect(resolveTools(catalogueEntries(server), aiTools, local, ["uploadMediaTool"])).toEqual({
      names: ["get_site_setup", "list_pages", "upload_media"],
      unresolved: [],
    });
  });

  it("names a local factory that spreads a shared tool after that tool, unless it sets its own name", () => {
    const aiTools = new Map([["redeliverTool", "redeliver_webhook_delivery"]]);
    const files = new Map([
      ["src/replay.ts", `import { redeliverTool, type AiTool } from "@cmssy/ai-tools";
export function createReplayTool(client: CmssyApi): AiTool<Input> {
  const query = { name: "not_the_tool" };
  return { ...redeliverTool, inputSchema, async execute() { return { name: "a_result" }; } };
}
export function createRenamedTool(client) {
  return { ...redeliverTool, name: "replay_delivery" };
}`],
    ]);
    expect([...localToolFactories(files, aiTools)]).toEqual([
      ["createReplayTool", "redeliver_webhook_delivery"],
      ["createRenamedTool", "replay_delivery"],
    ]);
  });

  it("leaves a local factory unnamed when its shared tool is unknown, instead of taking the next factory's name", () => {
    const files = new Map([
      ["src/replay.ts", `import { removedTool } from "@cmssy/ai-tools";
export function createReplayTool(client) {
  return { ...removedTool, inputSchema };
}
export function createNextTool(client) {
  return { name: "next_tool" };
}`],
    ]);
    const local = localToolFactories(files, new Map());
    expect([...local]).toEqual([["createNextTool", "next_tool"]]);
    expect(resolveTools(["createReplayTool", "createNextTool"], new Map(), local)).toEqual({
      names: ["next_tool"],
      unresolved: ["createReplayTool"],
    });
  });

  it("follows the import of the shared tool, not the spelling of its local name", () => {
    const aiTools = new Map([["redeliverTool", "redeliver_webhook_delivery"]]);
    const files = new Map([
      ["src/alias.ts", `import { redeliverTool as shared } from "@cmssy/ai-tools";
export function createAliasTool(client) { return { ...shared, inputSchema }; }`],
      ["src/shadow.ts", `import { redeliverTool } from "@cmssy/ai-tools";
export function createShadowTool(redeliverTool) { return { ...redeliverTool, inputSchema }; }`],
      ["src/other.ts", `import { redeliverTool } from "./local-tools.js";
export function createOtherTool(client) { return { ...redeliverTool, inputSchema }; }`],
    ]);
    expect([...localToolFactories(files, aiTools)]).toEqual([["createAliasTool", "redeliver_webhook_delivery"]]);
  });

  it("ignores a private function that shares its name with an exported factory", () => {
    const files = new Map([
      ["src/a.ts", 'export function createReplayTool(client) { return { name: "replay_delivery" }; }'],
      ["src/b.ts", 'function createReplayTool() { return { name: "preview_delivery" }; }'],
    ]);
    expect([...localToolFactories(files, new Map())]).toEqual([["createReplayTool", "replay_delivery"]]);
  });

  it("reads a factory exported through a separate export list, under its exported name", () => {
    const files = new Map([
      ["src/replay.ts", `function createReplayTool(client) { return { name: "replay_delivery" }; }
function makeTool(client) { return { name: "renamed_export" }; }
export { createReplayTool, makeTool as createRenamedTool };`],
    ]);
    expect([...localToolFactories(files, new Map())]).toEqual([
      ["createReplayTool", "replay_delivery"],
      ["createRenamedTool", "renamed_export"],
    ]);
  });

  function readCalls(files) {
    const source = new Map(files);
    source.set("src/server.ts", `
      export function toolCatalogue(client, uploadTool) { return [uploadTool]; }
      ${files.get("src/server.ts") ?? ""}
    `);
    return catalogueArgs(source);
  }

  it("finds each toolCatalogue call with its file and upload argument", () => {
    const files = new Map([
      ["src/server.ts", "for (const tool of toolCatalogue(client, uploadMediaTool)) {}"],
      ["src/hosted-server.ts", "import { toolCatalogue } from \"./server.js\"; for (const t of toolCatalogue(\n    unresolvedClient,\n    uploadMediaFromUrlTool as AiTool,\n  )) {}"],
      ["src/__tests__/x.test.ts", "toolCatalogue(client, fakeTool)"],
    ]);
    expect(readCalls(files)).toEqual([
      { file: "src/server.ts", id: "uploadMediaTool" },
      { file: "src/hosted-server.ts", id: "uploadMediaFromUrlTool" },
    ]);
  });

  it("reads the base upload tool when each transport overrides its description or schema", () => {
    const files = new Map([
      ["src/server.ts", 'toolCatalogue(client, { ...uploadMediaTool, description: "Local" })'],
      ["src/hosted-server.ts", `import { toolCatalogue } from "./server.js"; toolCatalogue(
        unresolvedClient,
        {
          ...uploadMediaFromUrlTool,
          inputSchema: z.strictObject({ ...uploadMediaFromUrlTool.inputSchema.shape }),
        } as AiTool,
      )`],
    ]);
    expect(readCalls(files)).toEqual([
      { file: "src/server.ts", id: "uploadMediaTool" },
      { file: "src/hosted-server.ts", id: "uploadMediaFromUrlTool" },
    ]);
  });

  it("flags a catalogue argument it cannot resolve instead of silently omitting a hosted tool", () => {
    const files = new Map([["src/hosted-server.ts", 'import { toolCatalogue } from "./server.js"; toolCatalogue(client, { ...tools.upload })']]);
    expect(() => readCalls(files)).toThrow(/src\/hosted-server.ts/);
  });

  it("uses the transport name override and ignores nested names and commented calls", () => {
    const files = new Map([
      ["src/hosted-server.ts", `
        import { toolCatalogue } from "./server.js";
        // toolCatalogue(client, unusedTool)
        toolCatalogue(client, {
          ...uploadMediaFromUrlTool,
          name: "upload_remote_media",
          inputSchema: z.object({ name: z.string() }),
        } as AiTool)
      `],
    ]);
    const ids = readCalls(files).map((arg) => arg.id);
    const tools = new Map([["uploadMediaFromUrlTool", "upload_media"]]);
    expect(resolveTools(ids, tools, new Map())).toEqual({ names: ["upload_remote_media"], unresolved: [] });
  });

  it.each(["name: getName()", "...overrides", "[field]: value"])("rejects uncertain tool names from %s", (override) => {
    const files = new Map([["src/server.ts", `toolCatalogue(client, { ...uploadMediaTool, ${override} })`]]);
    expect(() => readCalls(files)).toThrow(/src\/server.ts/);
  });

  it.each(["shared.toolCatalogue", 'shared["toolCatalogue"]', "(shared.toolCatalogue)"])("includes hosted calls through %s", (callee) => {
    const files = new Map([
      ["src/server.ts", "toolCatalogue(client, localUpload)"],
      ['src/hosted-server.ts', `import * as shared from "./server.js"; ${callee}(client, { ...remoteUpload })`],
    ]);
    expect(readCalls(files)).toEqual([
      { file: "src/server.ts", id: "localUpload" },
      { file: "src/hosted-server.ts", id: "remoteUpload" },
    ]);
  });

  it("reports an unrecognized hosted registration instead of accepting only stdio", () => {
    const files = new Map([
      ["src/server.ts", "toolCatalogue(client, localUpload)"],
      ["src/hosted-server.ts", "registerRemote(client, remoteUpload)"],
    ]);
    expect(() => readCalls(files)).toThrow(/hosted-server/);
  });

  it("ignores unrelated methods alongside imported catalogue calls", () => {
    const files = new Map([
      ["src/hosted-server.ts", `
        import * as shared from "./server.js";
        import { toolCatalogue as bindTools } from "./server.js";
        registry.toolCatalogue();
        registry.toolCatalogue(client, unrelatedTool);
        shared.toolCatalogue(client, remoteUpload);
        bindTools(client, alternateUpload);
      `],
    ]);
    expect(readCalls(files)).toEqual([
      { file: "src/hosted-server.ts", id: "remoteUpload" },
      { file: "src/hosted-server.ts", id: "alternateUpload" },
    ]);
  });

  it("allows hosted tools registered directly without the shared catalogue", () => {
    const files = new Map([
      ["src/server.ts", "toolCatalogue(client, localUpload)"],
      ["src/hosted-server.ts", 'server.registerTool("upload_media_from_url", {}, handler)'],
    ]);
    expect(readCalls(files)).toEqual([{ file: "src/server.ts", id: "localUpload" }]);
    expect(registeredConstants(files)).toEqual(['"upload_media_from_url"']);
  });

  it("follows a local alias even alongside direct hosted registrations", () => {
    const files = new Map([
      ["src/hosted-server.ts", `
        import { toolCatalogue } from "./server.js";
        const bind = toolCatalogue;
        bind(client, remoteUpload);
        server.registerTool("list_workspaces", {}, handler);
      `],
    ]);
    expect(readCalls(files)).toEqual([{ file: "src/hosted-server.ts", id: "remoteUpload" }]);
  });

  it.each([
    'import { toolCatalogue as other } from "./audit/server.js"; other()',
    'function run(bindTools: () => void) { bindTools(); }',
  ])("ignores calls to a different declaration: %s", (unrelated) => {
    const files = new Map([
      ["src/hosted-server.ts", `
        import { toolCatalogue as bindTools } from "./server.js";
        bindTools(client, remoteUpload);
        ${unrelated}
      `],
    ]);
    expect(readCalls(files)).toEqual([{ file: "src/hosted-server.ts", id: "remoteUpload" }]);
  });

  it("matches the catalogue symbol across overloads", () => {
    const files = new Map([
      ["src/server.ts", `
        export function toolCatalogue(client: "local", tool: unknown): unknown[];
        export function toolCatalogue(client: "remote", tool: unknown): unknown[];
        export function toolCatalogue(client, tool) { return [tool] }
        toolCatalogue("local", localUpload);
      `],
      ["src/hosted-server.ts", 'import { toolCatalogue } from "./server.js"; toolCatalogue("remote", remoteUpload)'],
    ]);
    expect(catalogueArgs(files)).toEqual([
      { file: "src/server.ts", id: "localUpload" },
      { file: "src/hosted-server.ts", id: "remoteUpload" },
    ]);
  });

  it("ignores functions that only share the catalogue signature", () => {
    const files = new Map([["src/server.ts", `
      const audit: typeof toolCatalogue = () => [];
      audit(client, unrelatedTool);
      toolCatalogue(client, localUpload);
    `]]);
    expect(readCalls(files)).toEqual([{ file: "src/server.ts", id: "localUpload" }]);
  });

  it.each([
    'const key = "toolCatalogue"; shared[key]',
    'const { toolCatalogue: bind } = shared; bind',
    'shared.toolCatalogue!',
  ])("recognizes the exported function through %s", (reference) => {
    const files = new Map([
      ["src/hosted-server.ts", `import * as shared from "./server.js"; ${reference}(client, remoteUpload)`],
    ]);
    expect(readCalls(files)).toEqual([{ file: "src/hosted-server.ts", id: "remoteUpload" }]);
  });

  it.each([
    'const key = "log"; const { [key]: log } = { log: () => {} }; log()',
    'let { toolCatalogue: bind } = shared; bind = () => []; bind(client, unrelatedTool)',
  ])("ignores unrelated destructured calls: %s", (unrelated) => {
    const files = new Map([
      ["src/hosted-server.ts", `
        import * as shared from "./server.js";
        shared.toolCatalogue(client, remoteUpload);
        ${unrelated}
      `],
    ]);
    expect(readCalls(files)).toEqual([{ file: "src/hosted-server.ts", id: "remoteUpload" }]);
  });

  it("finds tools registered directly on the server", () => {
    const files = new Map([["src/hosted-server.ts", 'server.registerTool(\n    LIST_WORKSPACES_TOOL,\n  {});\nserver.registerTool("ping_tool", {});']]);
    expect(registeredConstants(files)).toEqual(["LIST_WORKSPACES_TOOL", '"ping_tool"']);
    expect(resolveTools(registeredConstants(files), new Map(), new Map([["LIST_WORKSPACES_TOOL", "list_workspaces"]])).names).toEqual(["list_workspaces", "ping_tool"]);
  });

  it("reports an entry it cannot name instead of dropping it", () => {
    expect(resolveTools(["mysteryTool"], new Map(), new Map()).unresolved).toEqual(["mysteryTool"]);
  });
});

describe("webhook events", () => {
  it("expands a|b|c shorthand and ignores wildcards", () => {
    const groups = new Set(["content", "form", "order"]);
    const names = eventMentions(llms, groups).map((m) => m.name);
    expect(names).toEqual(["content.changed", "form.created", "form.updated", "form.deleted"]);
    expect(eventMentions("`order.*` and `subject.ids`", groups)).toEqual([]);
  });

  it("derives event groups from the code's event names", () => {
    expect([...eventGroups(["order.paid", "order.created", "price_list.updated"])]).toEqual(["order", "price_list"]);
    expect(eventMentions("`price_list.updated` and `unknown.thing`", eventGroups(["price_list.updated"])).map((m) => m.name)).toEqual(["price_list.updated"]);
  });

  it("reads every *WebhookEventValues array", () => {
    const js = 'export const orderWebhookEventValues = [\n    "order.paid",\n    "order.created",\n];\nexport const jobWebhookEventValues = ["job.ended"];\nexport const returnStatusValues = ["requested"];';
    expect([...eventValuesFromTypes(js)].sort()).toEqual(["job.ended", "order.created", "order.paid"]);
  });
});

describe("@cmssy/types vocabulary", () => {
  it("reads declared property names and *Values strings", () => {
    expect([...declaredProperties("export type J = {\n    kind: Kind;\n    readonly status?: S;\n};")]).toEqual(["kind", "status"]);
    expect([...enumValues('export const jobKindValues = [\n    "record_import",\n];\nexport const x = ["no"];')]).toEqual(["record_import"]);
  });
});

describe("env mentions", () => {
  it("finds CMSSY_* names with their line", () => {
    expect(envMentions("a\nSet `CMSSY_API_TOKEN` and CMSSY_ORG_SLUG.\nCMSSY__X")).toEqual([
      { name: "CMSSY_API_TOKEN", line: 2 },
      { name: "CMSSY_ORG_SLUG", line: 2 },
    ]);
  });

  it("keeps a framework prefix as part of the name", () => {
    expect(envMentions("`NEXT_PUBLIC_CMSSY_ORG` and PUBLIC_CMSSY_X1").map((m) => m.name)).toEqual(["NEXT_PUBLIC_CMSSY_ORG", "PUBLIC_CMSSY_X1"]);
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
    const { names, reexports } = dtsExports(files, "dist/index.d.ts");
    expect([...names].sort()).toEqual(["BlockProps", "CMSSY_TAG", "CmssyConfig", "Helper", "defineBlock", "fields"]);
    expect(reexports).toEqual([]);
  });

  it("returns package re-exports for the caller to resolve", () => {
    const files = new Map([["dist/index.d.ts", "export * from '@cmssy/types';\nexport declare const a: 1;"]]);
    expect(dtsExports(files, "dist/index.d.ts").reexports).toEqual(["@cmssy/types"]);
  });

  it("maps only a 404 on the requested package's metadata to not on npm", () => {
    expect(isNotOnNpm(new HttpError(npmMetadataUrl("@cmssy/gone"), 404), "@cmssy/gone")).toBe(true);
    expect(isNotOnNpm(new HttpError(npmMetadataUrl("@cmssy/other"), 404), "@cmssy/gone")).toBe(false);
    expect(isNotOnNpm(new HttpError("https://registry.npmjs.org/@cmssy/gone/-/gone-1.0.0.tgz", 404), "@cmssy/gone")).toBe(false);
    expect(isNotOnNpm(new HttpError(npmMetadataUrl("@cmssy/gone"), 500), "@cmssy/gone")).toBe(false);
    expect(isNotOnNpm(new Error(`${npmMetadataUrl("@cmssy/gone")} answered 404`), "@cmssy/gone")).toBe(false);
  });
});

describe("locale parity", () => {
  it("checks only the enabled English and Polish documentation", () => {
    expect(LOCALES).toEqual(["en", "pl"]);
  });

  const html = '<h2 id="required">R</h2><h3 class="x">Step</h3><h3 id="one">1</h3><figure class="cb not-prose" data-lang="ts"></figure>';

  it("reads heading ids, heading count and code blocks", () => {
    expect(articleHeadings(html)).toEqual(["h2#required", "h3#one"]);
    expect(headingCount(html)).toBe(3);
    expect(codeBlockCount(html)).toBe(1);
  });

  it("reports missing ids and a code block count that differs", () => {
    const en = { headings: ["h2#a", "h2#b"], headingCount: 2, fences: 2 };
    const pl = { headings: ["h2#a", "h2#c"], headingCount: 2, fences: 1 };
    expect(parityProblems("/docs/x", { en, pl })).toEqual([
      "/docs/x [pl] headings differ from en: missing h2#b; extra h2#c",
      "/docs/x [pl] has 1 code blocks, en has 2",
    ]);
  });

  it("reports a locale that answers 404 and skips comparing it", () => {
    const en = { headings: ["h2#a"], headingCount: 1, fences: 0 };
    expect(parityProblems("/docs/x", { en, pl: { status: 404 } })).toEqual(["/docs/x [pl] answers 404"]);
  });

  it("reports the same ids in a different order", () => {
    const en = { headings: ["h2#a", "h2#b"], headingCount: 2, fences: 0 };
    expect(parityProblems("/docs/x", { en, pl: { headings: ["h2#b", "h2#a"], headingCount: 2, fences: 0 } })).toEqual([
      "/docs/x [pl] headings differ from en: same ids in a different order",
    ]);
  });
});

describe("locale fallback", () => {
  const page = (body) => `<nav><p>Navigation text that is long enough to count</p></nav><article><header><h1>Title</h1></header>${body}</article><footer>x</footer>`;

  it("reads article text units and skips code", () => {
    const html = page('<p>Read the header, wait that long, then retry &amp; go.</p><ul><li><p>One item</p></li></ul><figure class="cb not-prose"><pre>const a = "not prose";</pre></figure><p>Call <code>get_page</code> first.</p>');
    expect(textUnits(html)).toEqual(["Title", "Read the header, wait that long, then retry & go.", "One item", "Call first."]);
    expect(decodeEntities("a&nbsp;&#x27;b&#39;&quot;")).toBe("a 'b'\"");
  });

  it("treats only long prose with real words as translatable", () => {
    expect(looksTranslatable("Read the header, wait that long, then retry the request.")).toBe(true);
    expect(looksTranslatable("Short sentence here.")).toBe(false);
    expect(looksTranslatable("Delivery API, block registry, workspace, webhook, SDK, Next.js")).toBe(false);
    expect(looksTranslatable("https://www.cmssy.com/docs/api/rate-limits CMSSY_API_TOKEN @cmssy/core")).toBe(false);
  });

  it("flags a localized unit identical to en once", () => {
    const en = ["Read the header, wait that long, then retry the request.", "Delivery API, block registry, workspace and SDK", "Free"];
    const pl = ["Przeczytaj nagłówek i odczekaj tyle sekund.", "Read the header, wait that long, then retry the request.", "Read the header, wait that long, then retry the request.", "Delivery API, block registry, workspace and SDK", "Free"];
    expect(fallbackUnits(en, pl)).toEqual(["Read the header, wait that long, then retry the request."]);
  });

  it("finds the markdown line of a rendered unit", () => {
    const md = "# T\n\nSome **bold** and [a link](https://x.y) text that goes on.\n- **Dev host** toggle";
    expect(lineOf(md, "Some bold and a link text that goes on.")).toBe(3);
    expect(lineOf(md, "Dev host", { bold: true })).toBe(4);
    expect(lineOf(md, "nothing like this")).toBeNull();
  });
});

describe("UI labels", () => {
  const en = flattenMessages({ settings: { title: "Settings", ai: "AI provider" }, pages: { devHost: { button: "Dev host" }, trash: "Trash" }, perm: { approve: "Approve pages" } });
  const pl = flattenMessages({ settings: { title: "Ustawienia", ai: "Dostawca AI" }, pages: { devHost: { button: "Dev host" }, trash: "Kosz" }, perm: { approve: "Zatwierdzanie stron" } });
  const de = flattenMessages({ settings: { title: "Einstellungen", ai: "KI-Anbieter" }, pages: { devHost: { button: "Dev-Host" }, trash: "Papierkorb" }, perm: { approve: "Seiten freigeben" } });

  it("reads bold text, menu paths and flattened messages", () => {
    expect(boldTexts("<p><strong>x</strong></p><article><p><strong>Settings → <em>AI</em> provider</strong> and <strong>Trash</strong></p></article>")).toEqual(["Settings → AI provider", "Trash"]);
    expect(labelSegments("Settings → AI provider")).toEqual(["Settings", "AI provider"]);
    expect(en.get("pages.devHost.button")).toBe("Dev host");
  });

  it("flags a menu path segment the locale's messages do not have", () => {
    const problems = labelProblems({ path: "/docs/x", locale: "pl", enBolds: ["Settings → AI provider"], localeBolds: ["Ustawienia → Dostawcy AI"], en, messages: pl });
    expect(problems.map((p) => p.message)).toEqual(['[pl] quotes **Ustawienia → Dostawcy AI**, but "Dostawcy AI" is no label in messages/pl.json']);
    expect(labelProblems({ path: "/docs/x", locale: "en", enBolds: ["Settings → Connectors"], localeBolds: ["Settings → Connectors"], en, messages: en, ignore: new Set(["Settings → Connectors"]) })).toEqual([]);
  });

  it("flags the locale bold at the same position when it is not the panel label", () => {
    const problems = labelProblems({ path: "/docs/x", locale: "de", enBolds: ["Dev host", "Approve pages", "Trash"], localeBolds: ["Dev host", "Seiten freigeben", "Papierkorbs"], en, messages: de });
    expect(problems.map((p) => p.message)).toEqual(["[de] writes **Dev host** where messages/de.json labels en **Dev host** as **Dev-Host** (pages.devHost.button)"]);
    expect(problems[0].enBold).toBe("Dev host");
  });

  it("marks a bold that opens a list item with a colon as a lead-in term", () => {
    const html = "<article><ul><li><strong>Trash</strong>: deleted pages.</li></ul><p>Open <strong>Trash</strong>: now.</p></article>";
    expect(boldEntries(html)).toEqual([{ text: "Trash", leadIn: true }, { text: "Trash", leadIn: false }]);
    expect(labelProblems({ path: "/docs/x", locale: "de", enBolds: ["Trash"], localeBolds: ["Trash"], en, messages: de, leadIns: [true] })).toEqual([]);
  });

  it("skips lowercase prose, code-defined labels, ignored labels and unaligned pages", () => {
    const base = { path: "/docs/x", locale: "de", en, messages: de };
    expect(labelProblems({ ...base, enBolds: ["Trash"], localeBolds: ["die einstellungen"] })).toEqual([]);
    expect(labelProblems({ ...base, enBolds: ["Trash"], localeBolds: ["Trash"], literals: codeLiterals('```ts\nfields.text({ label: "Trash" })\n```') })).toEqual([]);
    expect(labelProblems({ ...base, enBolds: ["Trash"], localeBolds: ["Trash"], ignore: new Set(["Trash"]) })).toEqual([]);
    expect(labelProblems({ ...base, enBolds: ["Trash", "Dev host"], localeBolds: ["Trash"] })).toEqual([]);
    expect(labelProblems({ ...base, enBolds: ["Trash"], localeBolds: ["Trash"], pathsOnly: true })).toEqual([]);
  });

  it("flags another real label at the position, but accepts a neighbour swap", () => {
    const base = { path: "/docs/x", locale: "de", en, messages: de };
    expect(labelProblems({ ...base, enBolds: ["Trash"], localeBolds: ["Einstellungen"] }).map((p) => p.message)).toEqual([
      "[de] writes **Einstellungen** where messages/de.json labels en **Trash** as **Papierkorb** (pages.trash)",
    ]);
    expect(labelProblems({ ...base, enBolds: ["Trash", "Settings"], localeBolds: ["Einstellungen", "Papierkorb"] })).toEqual([]);
  });

  it("does not treat a short shared prefix as the same word", () => {
    expect(labelProblems({ path: "/docs/x", locale: "de", en, messages: de, enBolds: ["Trash"], localeBolds: ["Papier"] })).toHaveLength(1);
  });

  it("reports each wrong bold once per page", () => {
    const problems = labelProblems({ path: "/docs/x", locale: "de", en, messages: de, enBolds: ["Trash", "Trash"], localeBolds: ["Abfall", "Abfall"] });
    expect(problems).toHaveLength(1);
  });

  it("does not report a bold twice when its menu path is already wrong", () => {
    const problems = labelProblems({ path: "/docs/x", locale: "de", en, messages: de, enBolds: ["Settings → AI provider"], localeBolds: ["Einstellungen → KI"] });
    expect(problems).toHaveLength(1);
  });
});

describe("stated numbers", () => {
  const sources = {
    limits: { delivery: { serverPerWorkspacePerMinute: { free: 1200, pro: 3000 } }, protection: [{ name: "heavy", value: 2 }] },
    plans: { plans: [{ id: "free", limits: { maxStorageMb: 1024, maxPages: 25 } }, { id: "pro", limits: { maxStorageMb: 30720, maxPages: null } }] },
  };
  const at = (page, line) => `${page.path} (llms-full.txt:${line})`;
  const page = {
    path: "/docs/x",
    body: "intro\nsized by plan: 1,200 requests a minute on Free, 2,000 on Pro.\nA workspace runs at most two at once.\n| Storage | 1 GB | 30 GB |\n| Pages | 25 | unlimited |",
  };

  it("parses stated numbers, words, unlimited and yes/no", () => {
    expect(parseStated("20,000,000")).toBe(20000000);
    expect(parseStated("$3,000")).toBe(3000);
    expect(parseStated("Twenty")).toBe(20);
    expect(parseStated("unlimited")).toBeNull();
    expect(parseStated("yes")).toBe(true);
    expect(parseStated("lots")).toBeUndefined();
  });

  it("resolves source paths through arrays by id or name, with a divisor", () => {
    expect(resolveSource(sources, "plans:plans.pro.limits.maxStorageMb/1024")).toBe(30);
    expect(resolveSource(sources, "limits:protection.heavy.value")).toBe(2);
    expect(resolveSource(sources, "plans:plans.pro.limits.maxPages")).toBeNull();
    expect(() => resolveSource(sources, "plans:plans.team.limits.maxPages")).toThrow(/plans has no plans.team.limits.maxPages/);
    expect(() => resolveSource(sources, "nope:a")).toThrow(/unknown source/);
    expect(() => resolveSource({ limits: { a: { value: 1 } } }, "limits:a")).toThrow(/no number, boolean or null/);
    expect(resolveSource({ limits: { a: 1000 } }, "limits:a/3")).toBe(333.33);
  });

  it("reports a number that differs from the source, with its line", () => {
    const fact = { id: "server budget", match: "sized by plan: ([\\d,]+) requests a minute on Free, ([\\d,]+) on Pro", values: ["limits:delivery.serverPerWorkspacePerMinute.free", "limits:delivery.serverPerWorkspacePerMinute.pro"] };
    expect(factProblems(fact, page, sources, at)).toEqual([
      "/docs/x (llms-full.txt:2) states 2,000 for server budget, the API publishes 3000 (limits:delivery.serverPerWorkspacePerMinute.pro)",
    ]);
  });

  it("accepts matching words, units and unlimited", () => {
    const facts = [
      { id: "heavy", match: "at most (\\w+) at once", values: ["limits:protection.heavy.value"] },
      { id: "storage", match: "^\\| Storage \\| ([\\d,]+) GB \\| ([\\d,]+) GB \\|", values: ["plans:plans.free.limits.maxStorageMb/1024", "plans:plans.pro.limits.maxStorageMb/1024"] },
      { id: "pages", match: "^\\| Pages \\| ([^|]+) \\| ([^|]+) \\|", values: ["plans:plans.free.limits.maxPages", "plans:plans.pro.limits.maxPages"] },
    ];
    for (const fact of facts) expect(factProblems(fact, page, sources, at)).toEqual([]);
  });

  it("reports a stated value it cannot read", () => {
    const body = { path: "/docs/y", body: "A workspace runs at most several at once." };
    expect(factProblems({ id: "heavy", match: "at most (\\w+) at once", values: ["limits:protection.heavy.value"] }, body, sources, at)).toEqual([
      '/docs/y (llms-full.txt:1) states "several" for limits:protection.heavy.value, which this check cannot read as a number',
    ]);
  });

  it("reads numbers with locale thousands separators", () => {
    expect(numberSequence("1 200 żądań, 3.000 na Pro i 6\u00a0000; 1,5 GB\n25\n30")).toEqual([1200, 3000, 6000, 1, 25, 30]);
  });

  it("checks a localized page states the published numbers in order", () => {
    const fact = { id: "server budget", match: "sized by plan: ([\\d,]+) requests a minute on Free, ([\\d,]+) on Pro", values: ["limits:delivery.serverPerWorkspacePerMinute.free", "limits:delivery.serverPerWorkspacePerMinute.pro"] };
    expect(localeFactProblems(fact, page, sources, "pl", ["Budżet: 1 200 żądań na minutę na Free, 3000 na Pro."])).toEqual([]);
    expect(localeFactProblems(fact, page, sources, "pl", ["Budżet: 1 200 żądań na minutę na Free, 2000 na Pro."])).toEqual([
      "/docs/x [pl] does not state 1200, 3000 in that order for server budget, as the API publishes (limits:delivery.serverPerWorkspacePerMinute.free, limits:delivery.serverPerWorkspacePerMinute.pro)",
    ]);
    const words = { id: "heavy", match: "at most (\\w+) at once", values: ["limits:protection.heavy.value"] };
    expect(localeFactProblems(words, page, sources, "pl", ["nic"])).toEqual([]);
  });

  it("reports a fact whose sentence is gone and throws on a miscounted fact", () => {
    expect(factProblems({ id: "gone", match: "no such sentence (\\d+)", values: ["limits:protection.heavy.value"] }, page, sources, at)).toEqual([
      '/docs/x no longer says what docs-facts.json fact "gone" looks for: reword the fact or check the page',
    ]);
    expect(() => factProblems({ id: "bad", match: "at most (\\w+) at once", values: [] }, page, sources, at)).toThrow(/captures 1 values but names 0/);
  });

  it("keeps docs-facts.json readable", () => {
    const config = JSON.parse(readFileSync(new URL("./docs-facts.json", import.meta.url), "utf8"));
    expect(Object.keys(config.sources).sort()).toEqual(["limits", "plans"]);
    for (const fact of config.facts) {
      const groups = new RegExp(`${fact.match}|`).exec("").length - 1;
      expect(groups, fact.id).toBe(fact.values.length);
      expect(fact.page, fact.id).toMatch(/^\/docs\//);
    }
    for (const entry of config.notAdminLabels) expect(entry.why).toBeTruthy();
  });
});

describe("exit codes", () => {
  it("exits 2, not 1, when a source cannot be fetched", () => {
    const run = spawnSync(process.execPath, ["scripts/check-docs-drift.mjs", "--skip-parity"], {
      env: { ...process.env, DOCS_SITE: "http://127.0.0.1:9" },
      encoding: "utf8",
      timeout: 60_000,
    });
    expect(run.status).toBe(2);
    expect(run.stderr).toMatch(/^Docs drift check failed: /);
  }, 70_000);
});
