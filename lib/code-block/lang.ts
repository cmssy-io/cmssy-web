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

const PATH_COMMENT_RE =
  /^\s*(?:\/\/|#|--)\s*((?:[\w@.[\]-]+\/)*[\w@[\]-]*\.[\w.-]+|\.[\w.-]+)\s*$/;

export function filenameFromFirstLine(code: string): string | undefined {
  const first = code.split("\n", 1)[0] ?? "";
  const match = PATH_COMMENT_RE.exec(first);
  return match?.[1];
}
