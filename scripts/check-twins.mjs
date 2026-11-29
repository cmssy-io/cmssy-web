#!/usr/bin/env node
// Lints the Markdown twins as agents read them: <base>/llms-full.txt.
//
//   node scripts/check-twins.mjs [base-url] [--strict]
//
// Errors fail the run: a fence without a language, an image without alt text,
// a page without exactly one "# " heading, a "## " heading repeated on a page,
// a link to a docs .md twin that is not in the file. Warnings (slop words from
// docs/docs-audit/20 §3, one-word titles) are printed; --strict fails on them.
//
// base-url defaults to $CHECK_TWINS_BASE_URL, then https://www.cmssy.com.

const args = process.argv.slice(2);
const strict = args.includes("--strict");
const base = (
  args.find((arg) => !arg.startsWith("--")) ||
  process.env.CHECK_TWINS_BASE_URL ||
  "https://www.cmssy.com"
).replace(/\/+$/, "");

const SLOP = [
  "seamless", "seamlessly", "powerful", "robust", "effortless", "effortlessly",
  "blazing", "simply", "easily", "world-class", "supercharge",
  "delve", "leverage", "empower",
];
const SLOP_RE = new RegExp(`\\b(${SLOP.join("|")})\\b`, "i");

const headers = { "user-agent": "cmssy-web-twin-check", accept: "text/plain" };
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET?.trim();
if (bypass) headers["x-vercel-protection-bypass"] = bypass;

const ATTEMPTS = 4;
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
    return response;
  }
}

const response = await get(`${base}/llms-full.txt`);
if (!response.ok) {
  console.error(`${base}/llms-full.txt answered ${response.status}`);
  process.exit(1);
}
const full = await response.text();

function splitPages(text) {
  const pages = [];
  const re = /^---\ntitle: (.*)\n((?:[^\n]*\n)*?)---\n/gm;
  const starts = [...text.matchAll(re)].filter((match) => /^url: \S+$/m.test(match[2]));
  starts.forEach((match, index) => {
    const end = index + 1 < starts.length ? starts[index + 1].index : text.length;
    pages.push({
      title: match[1].replace(/^"|"$/g, ""),
      url: match[2].match(/^url: (\S+)$/m)[1],
      body: text.slice(match.index + match[0].length, end),
    });
  });
  return pages;
}

const pages = splitPages(full);
if (pages.length === 0) {
  console.error("llms-full.txt has no pages with title/url frontmatter");
  process.exit(1);
}
const pathOf = (url) => new URL(url).pathname.replace(/\/+$/, "") || "/";
const known = new Set(pages.map((page) => `${pathOf(page.url)}.md`));
const errors = [];
const warnings = [];

for (const page of pages) {
  const where = page.url.replace(/^https?:\/\/[^/]+/, "") || "/";
  let fenceMarker = "";
  let h1 = 0;
  const h2 = new Map();
  for (const line of page.body.split("\n")) {
    const fence = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fenceMarker) {
      if (
        fence &&
        fence[1][0] === fenceMarker[0] &&
        fence[1].length >= fenceMarker.length &&
        !fence[2].trim()
      )
        fenceMarker = "";
      continue;
    }
    if (fence) {
      if (!fence[2].trim()) errors.push(`${where}: fence without a language`);
      fenceMarker = fence[1];
      continue;
    }
    if (/^# \S/.test(line)) h1++;
    const second = line.match(/^## (.+)$/);
    if (second) h2.set(second[1].trim(), (h2.get(second[1].trim()) ?? 0) + 1);
    if (/!\[\s*\]\(/.test(line)) errors.push(`${where}: image without alt text`);
    for (const link of line.matchAll(/\]\((https?:\/\/[^)\s#?]+\.md)(?:[?#][^)]*)?\)/g)) {
      const target = link[1];
      if (target.startsWith(base) || /\/\/(?:www\.)?cmssy\.com\//.test(target)) {
        const path = pathOf(target);
        if (/^\/docs(?:\/|\.md$)/.test(path) && !known.has(path))
          errors.push(`${where}: link to a missing twin ${target}`);
      }
    }
    const slop = line.match(SLOP_RE);
    if (slop) warnings.push(`${where}: slop word "${slop[1]}"`);
  }
  if (h1 !== 1) errors.push(`${where}: ${h1} "# " headings, expected 1`);
  for (const [text, count] of h2) if (count > 1) errors.push(`${where}: "## ${text}" appears ${count} times`);
  if (page.title.trim().split(/\s+/).length < 2) warnings.push(`${where}: one-word title "${page.title}"`);
}

const unique = (list) => [...new Set(list)];
for (const line of unique(warnings)) console.log(`warning ${line}`);
for (const line of unique(errors)) console.log(`error   ${line}`);
console.log(`${pages.length} pages, ${unique(errors).length} errors, ${unique(warnings).length} warnings`);
if (errors.length || (strict && warnings.length)) process.exit(1);
