import { renderCodeBlockHtml } from "./code-block/render";

const CODE_BLOCK_RE =
  /<pre[^>]*>\s*<code([^>]*)>([\s\S]*?)<\/code>\s*<\/pre>/gi;

function decodeEntities(source: string): string {
  return source
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

const SHELL_START_RE =
  /^\s*(?:\$\s*)?(?:npx|npm|pnpm|yarn|bunx?|cd|git|curl|claude|brew|export|mkdir)\s/;

function guessLang(code: string): string | undefined {
  return SHELL_START_RE.test(code) ? "bash" : undefined;
}

export async function highlightRichTextCode(html: string): Promise<string> {
  const matches = [...html.matchAll(CODE_BLOCK_RE)];
  if (matches.length === 0) return html;

  let out = "";
  let cursor = 0;
  for (const match of matches) {
    const [full, attrs, rawCode] = match;
    const index = match.index ?? 0;
    out += html.slice(cursor, index);

    const langMatch = /language-([a-z0-9+#-]+)/i.exec(attrs);
    const code = decodeEntities(rawCode).replace(/\n$/, "");
    out += await renderCodeBlockHtml({
      code,
      lang: langMatch?.[1] ?? guessLang(code),
    });
    cursor = index + full.length;
  }
  out += html.slice(cursor);
  return out;
}
