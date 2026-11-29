#!/usr/bin/env node
// Every page has exactly one <h1> (lib/page-title.ts). Reads <base>/sitemap.xml,
// requests every <loc> - and, with --alternates, every hreflang alternate - and
// fails listing each page whose server HTML has a number of <h1> other than one.
//
//   node scripts/check-h1.mjs [base-url] [--alternates] [--keep-origin]
//
// base-url defaults to $CHECK_H1_BASE_URL, then https://www.cmssy.com. The
// sitemap lists canonical addresses (NEXT_PUBLIC_SITE_URL); unless
// --keep-origin is given they are requested from base-url instead, so a local
// build or a preview deployment checks itself, not production.
//
// A deployment behind Vercel Deployment Protection needs the bypass secret in
// $VERCEL_AUTOMATION_BYPASS_SECRET; it is sent as x-vercel-protection-bypass.
//
// No dependencies: Node's own fetch (Node 18+).

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const base = new URL(
  args.find((a) => !a.startsWith("--")) ||
    process.env.CHECK_H1_BASE_URL ||
    "https://www.cmssy.com",
);
const withAlternates = flags.has("--alternates");
const keepOrigin = flags.has("--keep-origin");
const CONCURRENCY = Number(process.env.CHECK_H1_CONCURRENCY || 4);
const ATTEMPTS = 4;

const headers = { "user-agent": "cmssy-web-h1-check", accept: "text/html" };
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET?.trim();
if (bypass) headers["x-vercel-protection-bypass"] = bypass;

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function get(url) {
  for (let attempt = 1; ; attempt++) {
    let response;
    try {
      response = await fetch(url, { headers, redirect: "follow" });
    } catch (error) {
      if (attempt >= ATTEMPTS) throw error;
      await sleep(1000 * attempt);
      continue;
    }
    const retry = response.status === 429 || response.status >= 500;
    if (retry && attempt < ATTEMPTS) {
      const after = Number(response.headers.get("retry-after"));
      await sleep(Number.isFinite(after) && after > 0 ? after * 1000 : 1500 * attempt);
      continue;
    }
    return { status: response.status, body: await response.text() };
  }
}

function decode(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .trim();
}

function onBase(url) {
  if (keepOrigin) return url;
  const parsed = new URL(url);
  return new URL(parsed.pathname + parsed.search, base).toString();
}

async function sitemapUrls(url, seen = new Set()) {
  if (seen.has(url)) return [];
  seen.add(url);
  const { status, body } = await get(url);
  if (status !== 200) throw new Error(`${url} answered ${status}`);
  // A sitemap index lists further sitemaps.
  if (/<sitemapindex[\s>]/i.test(body)) {
    const nested = [...body.matchAll(/<loc>([^<]+)<\/loc>/gi)].map((m) =>
      onBase(decode(m[1])),
    );
    const lists = await Promise.all(nested.map((n) => sitemapUrls(n, seen)));
    return lists.flat();
  }
  const urls = [];
  for (const [, entry] of body.matchAll(/<url>([\s\S]*?)<\/url>/gi)) {
    const loc = entry.match(/<loc>([^<]+)<\/loc>/i);
    if (loc) urls.push(decode(loc[1]));
    if (!withAlternates) continue;
    for (const [tag] of entry.matchAll(/<xhtml:link\b[^>]*>/gi)) {
      const href = tag.match(/href="([^"]+)"/i);
      if (href) urls.push(decode(href[1]));
    }
  }
  return urls;
}

/** <h1> elements in the served markup; scripts and comments do not count. */
export function countH1(html) {
  const markup = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<template\b[\s\S]*?<\/template>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  return (markup.match(/<h1[\s>]/gi) ?? []).length;
}

async function main() {
  const sitemap = new URL("/sitemap.xml", base).toString();
  const urls = [...new Set((await sitemapUrls(sitemap)).map(onBase))];
  if (urls.length === 0) {
    console.error(`FAILED: ${sitemap} lists no pages - nothing was checked.`);
    process.exit(1);
  }
  console.log(`Checking ${urls.length} pages from ${sitemap}`);

  const failures = [];
  let next = 0;
  async function worker() {
    while (next < urls.length) {
      const url = urls[next++];
      try {
        const { status, body } = await get(url);
        if (status !== 200) {
          failures.push(`${url}: HTTP ${status}`);
          continue;
        }
        const h1 = countH1(body);
        if (h1 !== 1) failures.push(`${url}: ${h1} <h1>`);
      } catch (error) {
        failures.push(`${url}: ${error instanceof Error ? error.message : error}`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  if (failures.length > 0) {
    console.error(`FAILED: ${failures.length} of ${urls.length} pages do not have exactly one <h1>:`);
    for (const failure of failures.sort()) console.error(`  ${failure}`);
    process.exit(1);
  }
  console.log(`All ${urls.length} pages have exactly one <h1>.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
