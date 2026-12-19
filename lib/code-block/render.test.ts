import { describe, expect, it } from "vitest";
import { highlightRichTextCode } from "../highlight-html";
import { filenameFromFirstLine, normalizeLang } from "./lang";
import { renderCodeBlockHtml } from "./render";

describe("normalizeLang", () => {
  it("maps aliases to one name", () => {
    expect(normalizeLang("typescript")).toBe("ts");
    expect(normalizeLang("Shell")).toBe("bash");
    expect(normalizeLang("yml")).toBe("yaml");
    expect(normalizeLang("tsx")).toBe("tsx");
  });

  it("treats a missing language as text", () => {
    expect(normalizeLang(undefined)).toBe("text");
    expect(normalizeLang("  ")).toBe("text");
  });
});

describe("filenameFromFirstLine", () => {
  it("reads a path comment", () => {
    expect(filenameFromFirstLine("// cmssy/blocks.ts\nexport {}")).toBe(
      "cmssy/blocks.ts",
    );
    expect(filenameFromFirstLine("# .env.local\nA=1")).toBe(".env.local");
    expect(filenameFromFirstLine("// app/[[...path]]/page.tsx")).toBe(
      "app/[[...path]]/page.tsx",
    );
  });

  it("ignores ordinary comments", () => {
    expect(filenameFromFirstLine("# install the CLI\nnpm i")).toBe(undefined);
    expect(filenameFromFirstLine("// see the docs. Then run it")).toBe(
      undefined,
    );
  });
});

describe("renderCodeBlockHtml", () => {
  it("wraps highlighted code with a floating copy button", async () => {
    const html = await renderCodeBlockHtml({
      code: "git status",
      lang: "sh",
    });
    expect(html).toMatch(/^<figure class="cb not-prose" data-lang="bash" data-terminal>/);
    expect(html).toContain('class="shiki');
    expect(html).toContain('<div class="cb-body"><pre');
    expect(html).toMatch(/<\/pre><button[^>]*data-cb-copy/);
    expect(html).not.toContain("cb-head");
  });

  it("puts filename, language and copy in a header", async () => {
    const html = await renderCodeBlockHtml({
      code: "// cmssy/blocks.ts\nexport const blocks = [];",
      lang: "typescript",
    });
    expect(html).toContain("data-head");
    expect(html).toContain('<span class="cb-file">cmssy/blocks.ts</span>');
    expect(html).toContain('<span class="cb-lang">ts</span>');
    expect(html).toMatch(/<figcaption class="cb-head">.*data-cb-copy.*<\/figcaption>/);
    expect(html.split("</figcaption>")[1]).not.toContain("cmssy/blocks.ts");
  });

  it("darkens light-theme colours that fail AA on the block surface", async () => {
    const html = await renderCodeBlockHtml({ code: "const a = 1; // x", lang: "ts" });
    expect(html).toContain("--shiki-light:#cf222e");
    expect(html).not.toContain("#D73A49");
  });

  it("keeps GraphQL variables readable in light mode", async () => {
    const html = await renderCodeBlockHtml({
      code: "query Page($slug: String!) { page(slug: $slug) { pageId } }",
      lang: "graphql",
    });
    expect(html).toContain("--shiki-light:#ad4700");
    expect(html).toContain("--shiki-dark:#FFAB70");
  });

  it("keeps a code block that is only a path comment as code", async () => {
    const html = await renderCodeBlockHtml({ code: "// cmssy/blocks.ts", lang: "ts" });
    expect(html).not.toContain("data-head");
    expect(html).toContain("cmssy/blocks.ts");
  });

  it("falls back to plain text for an unknown language", async () => {
    const html = await renderCodeBlockHtml({ code: "x", lang: "nope" });
    expect(html).toContain('data-lang="text"');
  });

  it("escapes the filename", async () => {
    const html = await renderCodeBlockHtml({
      code: "x",
      filename: '<a b="c">',
    });
    expect(html).toContain("&lt;a b=&quot;c&quot;&gt;");
  });
});

describe("highlightRichTextCode", () => {
  it("swaps every Tiptap code block for a code block", async () => {
    const html = await highlightRichTextCode(
      '<p>Run</p><pre><code class="language-bash">pnpm dev\n</code></pre><p>then</p><pre><code>a &amp;&amp; b</code></pre>',
    );
    expect(html.match(/<figure class="cb/g)).toHaveLength(2);
    expect(html).toMatch(/^<p>Run<\/p><figure/);
    expect(html).toContain('data-lang="text"');
    expect(html).toContain("a &#x26;&#x26; b");
  });

  it("reads an untagged shell command as bash", async () => {
    const html = await highlightRichTextCode(
      "<pre><code>npx @cmssy/cli@latest init</code></pre><pre><code>hello</code></pre>",
    );
    expect(html).toContain('data-lang="bash"');
    expect(html).toContain('data-lang="text"');
  });

  it("leaves html without code untouched", async () => {
    expect(await highlightRichTextCode("<p>no code</p>")).toBe(
      "<p>no code</p>",
    );
  });
});

describe("terminal blocks", () => {
  it("draws the prompt on command lines and keeps it out of the code", async () => {
    const html = await renderCodeBlockHtml({
      code: "$ npx @cmssy/cli@latest init\ncd my-site && pnpm dev",
      lang: "bash",
    });
    expect(html).toContain("data-terminal");
    expect(html.match(/class="line cb-cmd"/g)).toHaveLength(2);
    expect(html).not.toContain("$ npx");
  });

  it("marks only the first line of a continued command", async () => {
    const html = await renderCodeBlockHtml({
      code: "claude mcp add \\\n  cmssy https://api.cmssy.io/mcp",
      lang: "bash",
    });
    expect(html.match(/class="line cb-cmd"/g)).toHaveLength(1);
  });

  it("rejects a comment after a continued command", async () => {
    const html = await renderCodeBlockHtml({ code: "pnpm install \\\n# optional", lang: "bash" });
    expect(html).not.toContain("data-terminal");
  });

  it("treats an escaped trailing backslash as the end of a command", async () => {
    const html = await renderCodeBlockHtml({ code: "echo a\\\\\nls", lang: "bash" });
    expect(html.match(/class="line cb-cmd"/g)).toHaveLength(2);
  });

  it("knows everyday commands", async () => {
    const html = await renderCodeBlockHtml({ code: "echo hello\nnode script.js\npwd", lang: "bash" });
    expect(html.match(/class="line cb-cmd"/g)).toHaveLength(3);
  });

  it("leaves a script with comments or output alone", async () => {
    const html = await renderCodeBlockHtml({ code: "# install\nnpm i", lang: "bash" });
    expect(html).not.toContain("data-terminal");
  });
});

describe("package manager variants", () => {
  it("renders npm, pnpm and bun panels with npm shown", async () => {
    const html = await renderCodeBlockHtml({ code: "npx @cmssy/cli@latest init", lang: "bash" });
    expect(html).toContain("data-pm");
    expect(html).toMatch(/data-cb-pm="npm" aria-pressed="true"/);
    expect(html).toMatch(/data-cb-variant="pnpm" hidden/);
    expect(html).toContain("dlx");
    expect(html).toContain("bunx");
    expect(html).toMatch(/<figcaption class="cb-head">.*data-cb-copy.*<\/figcaption>/);
  });

  it("leaves a block that names its manager alone", async () => {
    const html = await renderCodeBlockHtml({ code: "pnpm dev", lang: "bash" });
    expect(html).not.toContain("data-pm");
  });

  it("leaves a block with a filename alone", async () => {
    const html = await renderCodeBlockHtml({ code: "npm i x", lang: "bash", filename: "setup.sh" });
    expect(html).not.toContain("data-pm");
  });
});
