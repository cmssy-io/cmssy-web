const ALIASES: Record<string, string> = {
  typescript: "ts",
  javascript: "js",
  sh: "bash",
  shell: "bash",
  shellscript: "bash",
  zsh: "bash",
  console: "bash",
  terminal: "bash",
  yml: "yaml",
  gql: "graphql",
  plaintext: "text",
  plain: "text",
  txt: "text",
  md: "markdown",
};

export function normalizeLang(raw: string | null | undefined): string {
  const lang = (raw ?? "").trim().toLowerCase();
  if (!lang) return "text";
  return ALIASES[lang] ?? lang;
}

const SHELL_START_RE =
  /^\s*(?:\$\s*)?(?:npx|npm|pnpm|yarn|bunx?|cd|git|curl|claude|brew|export|mkdir)\s/;

export function guessLang(code: string): string | undefined {
  return SHELL_START_RE.test(code) ? "bash" : undefined;
}

export function fenceLang(raw: string | null | undefined, code: string): string {
  return raw?.trim() ? normalizeLang(raw) : (guessLang(code) ?? "text");
}

const PATH_COMMENT_RE =
  /^\s*(?:\/\/|#|--)\s*((?:[\w@.[\]-]+\/)*[\w@[\]-]*\.[\w.-]+|\.[\w.-]+)\s*$/;

export function filenameFromFirstLine(code: string): string | undefined {
  const first = code.split("\n", 1)[0] ?? "";
  const match = PATH_COMMENT_RE.exec(first);
  return match?.[1];
}
