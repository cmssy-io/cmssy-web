import type { HighlighterGeneric } from "shiki";
import { filenameFromFirstLine, normalizeLang, terminalCommands } from "./lang";
import { PACKAGE_MANAGERS, packageManagerVariants } from "./pm";

const THEMES = { light: "github-light", dark: "github-dark" } as const;
const LIGHT_AA = {
  "github-light": { "#d73a49": "#cf222e", "#6a737d": "#57606a", "#e36209": "#ad4700" },
};
const PRELOADED = [
  "ts",
  "tsx",
  "js",
  "jsx",
  "bash",
  "json",
  "graphql",
  "yaml",
  "astro",
  "http",
  "diff",
  "html",
  "css",
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Highlighter = HighlighterGeneric<any, any>;

let highlighter: Promise<Highlighter> | null = null;

function getHighlighter(): Promise<Highlighter> {
  highlighter ??= import("shiki").then(({ createHighlighter }) =>
    createHighlighter({
      themes: [THEMES.light, THEMES.dark],
      langs: PRELOADED,
    }),
  );
  return highlighter;
}

async function resolveLang(h: Highlighter, lang: string): Promise<string> {
  if (lang === "text") return "text";
  if (h.getLoadedLanguages().includes(lang)) return lang;
  const { bundledLanguages } = await import("shiki");
  if (!(lang in bundledLanguages)) return "text";
  try {
    await h.loadLanguage(lang as keyof typeof bundledLanguages);
    return lang;
  } catch {
    return "text";
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const COPY_ICON =
  '<svg class="cb-icon-copy" aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const CHECK_ICON =
  '<svg class="cb-icon-check" aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

const COPY_BUTTON = `<button type="button" class="cb-copy" data-cb-copy>${COPY_ICON}${CHECK_ICON}</button>`;

export type CodeBlockInput = {
  code: string;
  lang?: string | null;
  filename?: string;
};

export async function renderCodeBlockHtml({
  code,
  lang: rawLang,
  filename,
}: CodeBlockInput): Promise<string> {
  const h = await getHighlighter();
  const lang = await resolveLang(h, normalizeLang(rawLang));
  const newline = code.indexOf("\n");
  const fileFromCode =
    filename || newline < 0 ? undefined : filenameFromFirstLine(code);
  const body = fileFromCode ? code.slice(newline + 1) : code;
  const shell = lang === "bash" && !filename && !fileFromCode;
  const highlight = (source: string) => {
    const terminal = shell ? terminalCommands(source) : null;
    const highlighted = h.codeToHtml(terminal ? terminal.code : source, {
      lang,
      themes: THEMES,
      defaultColor: false,
      colorReplacements: LIGHT_AA,
    });
    let line = 0;
    const html = terminal
      ? highlighted.replace(/<span class="line">/g, (match) =>
          terminal.starts[line++] ? '<span class="line cb-cmd">' : match,
        )
      : highlighted;
    return { html, terminal: Boolean(terminal) };
  };
  const variants = shell ? packageManagerVariants(body) : null;

  if (variants) {
    const rendered = PACKAGE_MANAGERS.map((pm) => ({ pm, ...highlight(variants[pm]) }));
    const tabs = PACKAGE_MANAGERS.map(
      (pm, index) =>
        `<button type="button" class="cb-pm-tab" data-cb-pm="${pm}" aria-pressed="${index === 0}">${pm}</button>`,
    ).join("");
    const panels = rendered
      .map(
        ({ pm, html }, index) =>
          `<div class="cb-variant" data-cb-variant="${pm}"${index === 0 ? "" : " hidden"}>${html}</div>`,
      )
      .join("");
    return `<figure class="cb not-prose" data-lang="bash" data-head data-pm${
      rendered.every((variant) => variant.terminal) ? " data-terminal" : ""
    }><figcaption class="cb-head"><span class="cb-pm">${tabs}</span>${COPY_BUTTON}</figcaption><div class="cb-body">${panels}</div></figure>`;
  }

  const { html: pre, terminal } = highlight(body);
  const file = filename ?? fileFromCode;
  const langLabel = lang === "text" ? "" : lang;

  const head = file
    ? `<figcaption class="cb-head"><span class="cb-file">${escapeHtml(file)}</span>${
        langLabel ? `<span class="cb-lang">${escapeHtml(langLabel)}</span>` : ""
      }${COPY_BUTTON}</figcaption>`
    : "";
  const floating = file ? "" : COPY_BUTTON;

  return `<figure class="cb not-prose" data-lang="${escapeHtml(lang)}"${
    file ? " data-head" : ""
  }${terminal ? " data-terminal" : ""}>${head}<div class="cb-body">${pre}${floating}</div></figure>`;
}
