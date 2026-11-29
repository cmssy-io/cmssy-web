import rehypeParse from "rehype-parse";
import rehypeRemark from "rehype-remark";
import remarkGfm from "remark-gfm";
import remarkStringify from "remark-stringify";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { fenceLang } from "@/lib/code-block/lang";

export function isDocsPath(path: string): boolean {
  return path === "/docs" || path.startsWith("/docs/");
}

function absoluteUrl(href: string, base: string): string {
  return href.startsWith("/") && !href.startsWith("//") ? `${base}${href}` : href;
}

/** Site-relative becomes absolute; a docs page points at its Markdown twin. */
export function markdownHref(href: string, base: string): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const cut = href.search(/[?#]/);
  const path = cut === -1 ? href : href.slice(0, cut);
  const suffix = cut === -1 ? "" : href.slice(cut);
  const trimmed = path.replace(/\/+$/, "") || "/";
  if (!isDocsPath(trimmed) || /\.(md|txt)$/.test(trimmed)) {
    return `${base}${path}${suffix}`;
  }
  return `${base}${trimmed}.md${suffix}`;
}

function tagFences() {
  return (tree: Parameters<typeof visit>[0]) => {
    visit(tree, "code", (node) => {
      const code = node as unknown as { lang?: string | null; value: string };
      code.lang = fenceLang(code.lang, code.value);
    });
  };
}

function rewriteUrls(base: string) {
  return (tree: Parameters<typeof visit>[0]) => {
    visit(tree, (node) => {
      if (node.type !== "link" && node.type !== "image") return;
      const target = node as unknown as { url: string };
      target.url =
        node.type === "image"
          ? absoluteUrl(target.url, base)
          : markdownHref(target.url, base);
    });
  };
}

export function htmlToMarkdown(html: string, base = ""): string {
  const markdown = unified()
    .use(rehypeParse, { fragment: true })
    .use(rehypeRemark)
    .use(rewriteUrls, base)
    .use(tagFences)
    .use(remarkGfm, { tablePipeAlign: false })
    .use(remarkStringify, { bullet: "-", fences: true, listItemIndent: "one" })
    .processSync(html);
  return String(markdown).trim();
}
