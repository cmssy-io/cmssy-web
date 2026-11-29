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
  /^\s*(?:\$\s*)?(?:npx|npm|pnpm|yarn|bunx?|deno|node|cd|git|curl|wget|claude|brew|export|mkdir|echo|cat|ls|pwd|cp|mv|rm|touch|chmod|sudo|docker|vercel|open|code|python3?|pip3?|ssh|tar|unzip)(?:\s|$)/;

const PROMPT_RE = /^\s*\$\s+/;

/**
 * Lines of a shell block that start a command, or null when the block is not
 * a plain terminal session (comments, output or anything else in it).
 */
export function terminalCommands(code: string): { code: string; starts: boolean[] } | null {
  const lines = code.split("\n").map((line) => line.replace(PROMPT_RE, ""));
  const starts: boolean[] = [];
  let continued = false;
  for (const line of lines) {
    const blank = !line.trim();
    if (/^\s*#/.test(line)) return null;
    if (!blank && !continued && !SHELL_START_RE.test(line)) return null;
    starts.push(!blank && !continued);
    continued = /(?:^|[^\\])(?:\\\\)*\\\s*$/.test(line);
  }
  return starts.some(Boolean) ? { code: lines.join("\n"), starts } : null;
}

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
