import { isDocsPath } from "@/lib/docs-markdown";
import { labelForPage, pickLocalizedValue } from "@/lib/docs-nav";
import { localizedPath } from "@/lib/locale-path";
import { readChildPages, type ChildPage } from "@/services/pages";
import { siteUrl } from "@/lib/site-url";
import { fetchSiteConfig, resolveSiteLocales } from "@/services/site";

// Prerendered and kept in the global ISR cache, refreshed hourly and on every
// publish (the revalidate webhook clears CONTENT_TAG, which its CMS reads carry).
// Not force-dynamic: the CDN cache is per region, so a crawler from a cold
// region waited ~2.5 s on the CMS fan-out and Lighthouse timed out on it.
export const revalidate = 3600;

const INTRO = `> cmssy is a headless CMS with native commerce that an AI agent can run. You
> model structured content and products, and edit them visually or through any
> MCP client (Claude, Cursor, ...) via the cmssy MCP server; your own frontend
> renders them with the cmssy SDK (Next.js, Astro, React Router, React). cmssy never
> hosts your site.

## Key facts

- Content is composed from typed blocks; block schemas live in your frontend code.
- Data collections are models with records, delivered over a typed GraphQL API.
- Any MCP client connects through the cmssy MCP server and edits content, products and orders directly - never your code.
- Each connection is read-only or read-write; a read-only connection is refused every change on the server.
- Destructive MCP tools (refunds, order cancellations, page deletes) carry the MCP destructiveHint annotation; whether a client asks first depends on that client. The in-admin assistant holds them until a person approves.
- Built-in commerce: products, carts, orders, discounts, order pipelines. cmssy records payments; your payment provider processes them.
- Every field is multilingual by default.`;

const AGENT_START = [
  "/docs/start/quickstart",
  "/docs/api/mcp",
  "/docs/start/how-it-works",
  "/docs/blocks/define",
];

function line(page: ChildPage, locale: string, base: string): string {
  const path = localizedPath(page.fullSlug, locale, locale);
  // Agents read the Markdown twin of a docs page; everything else is HTML.
  // llmstxt.org list entries are Markdown links, `- [name](url)`; a bare
  // `name: url` is not a link to an agent (Lighthouse's llms-txt audit fails it
  // with "File does not appear to contain any links").
  const label = labelForPage(page, locale, locale).replace(/[[\]\\]/g, "\\$&");
  const description = pickLocalizedValue(page.seoDescription, locale, locale)
    .replace(/\s+/g, " ")
    .trim();
  const link = `- [${label}](${base}${path}${isDocsPath(path) ? ".md" : ""})`;
  return description ? `${link}: ${description}` : link;
}

/**
 * A page and everything under it, depth-first. Two levels below a section is
 * where the page tree stops in practice; the cap keeps a deep tree from
 * turning one crawler request into an unbounded fan-out.
 */
async function descendants(
  page: ChildPage,
  exclude: string | null,
  depth = 2,
): Promise<ChildPage[]> {
  if (depth === 0) return [];
  const children = (await readChildPages(page.fullSlug)).filter(
    (child) => child.id !== exclude,
  );
  const nested = await Promise.all(
    children.map(async (child) => [
      child,
      ...(await descendants(child, exclude, depth - 1)),
    ]),
  );
  return nested.flat();
}

export async function GET() {
  const [config, locales, topLevel] = await Promise.all([
    fetchSiteConfig(),
    resolveSiteLocales(),
    readChildPages("/"),
  ]);
  const locale = locales.defaultLocale;
  const base = siteUrl();
  const siteName = config?.siteName;
  const name =
    (typeof siteName === "object" && siteName
      ? (siteName[locale] ?? Object.values(siteName)[0])
      : siteName) || "cmssy";

  // Every page, straight from the CMS: one published today is listed today,
  // and nothing here can go stale on its own. The workspace's 404 page is the
  // one exclusion - pointing a crawler at an error helps nobody.
  const notFoundPageId = config?.notFoundPageId ?? null;
  const listed = topLevel.filter((page) => page.id !== notFoundPageId);
  const sections = await Promise.all(
    listed.map(async (page) => ({
      page,
      children: await descendants(page, notFoundPageId),
    })),
  );

  const trees = sections
    .filter(({ children }) => children.length > 0)
    .sort(
      (a, b) =>
        Number(isDocsPath(b.page.fullSlug)) - Number(isDocsPath(a.page.fullSlug)),
    );
  const leaves = sections.filter(({ children }) => children.length === 0);

  const bySlug = new Map(
    sections.flatMap(({ page, children }) => [page, ...children]).map((page) => [page.fullSlug, page]),
  );
  const start = AGENT_START.flatMap((slug) => {
    const page = bySlug.get(slug);
    return page ? [line(page, locale, base)] : [];
  });

  const body = [
    `# ${name}`,
    "",
    INTRO,
    "",
    ...(start.length > 0 ? ["## Start here (agents)", "", ...start, ""] : []),
    `The full documentation as one file: [llms-full.txt](${base}/llms-full.txt)`,
    "",
    ...trees.flatMap(({ page, children }) => [
      `## ${labelForPage(page, locale, locale)}`,
      "",
      line(page, locale, base),
      ...children.map((child) => line(child, locale, base)),
      "",
    ]),
    ...(leaves.length > 0
      ? ["## Pages", "", ...leaves.map(({ page }) => line(page, locale, base)), ""]
      : []),
  ].join("\n");

  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
