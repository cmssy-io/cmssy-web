import { readFile } from "node:fs/promises";
import {
  LOCALES,
  articleHeadings,
  catalogueArgs,
  catalogueEntries,
  catalogueRows,
  declaredProperties,
  enumValues,
  DRIFT_MARKER,
  FALLBACK_MIN_CHARS,
  boldEntries,
  codeLiterals,
  excerpt,
  factProblems,
  fallbackUnits,
  flattenMessages,
  labelProblems,
  localeFactProblems,
  lineOf,
  textUnits,
  HttpError,
  isNotOnNpm,
  npmMetadataUrl,
  eventGroups,
  cliCommands,
  cliMentions,
  codeBlockCount,
  headingCount,
  difference,
  dtsExports,
  envMentions,
  envNames,
  eventMentions,
  eventValuesFromTypes,
  importMentions,
  localToolFactories,
  parityProblems,
  registeredConstants,
  resolveTools,
  splitLlmsFull,
  splitSpecifier,
  stripRoot,
  toolMentions,
  toolsFromAiTools,
  typesEntry,
  untar,
} from "./docs-drift-lib.mjs";

const EXIT_CURRENT = 0;
const EXIT_PROBLEM_FOUND = 1;
const EXIT_CHECK_ITSELF_FAILED = 2;

const SITE = process.env.DOCS_SITE ?? "https://www.cmssy.com";
const API = (process.env.DOCS_API ?? "https://api.cmssy.io").replace(/\/$/, "");
const CMSSY_REPO_TOKEN = process.env.CMSSY_REPO_TOKEN?.trim();
const CMSSY_REPO_REF = process.env.CMSSY_REPO_REF?.trim() || "main";
const FACTS = new URL("./docs-facts.json", import.meta.url);
const TIMEOUT_MS = 30_000;
const CONCURRENCY = 6;
const asJson = process.argv.includes("--json");
const skipParity = process.argv.includes("--skip-parity");

async function fetchOnce(url, as, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "user-agent": "cmssy-docs-drift-check", ...headers },
    });
    if (!res.ok) throw new HttpError(url, res.status);
    if (as === "buffer") return Buffer.from(await res.arrayBuffer());
    if (as === "json") return await res.json();
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function get(url, as = "text", headers = {}) {
  try {
    return await fetchOnce(url, as, headers);
  } catch (first) {
    if (first instanceof HttpError && first.status === 404) throw first;
    try {
      return await fetchOnce(url, as, headers);
    } catch (second) {
      if (second instanceof HttpError) throw second;
      const why = second.name === "AbortError" ? `timed out after ${TIMEOUT_MS / 1000}s` : second.message;
      throw new Error(`${why.includes(url) ? why : `${url}: ${why}`} (after one retry; first: ${first.message})`);
    }
  }
}

async function githubRepo(repo) {
  const tarball = await get(`https://codeload.github.com/cmssy-io/${repo}/tar.gz/refs/heads/main`, "buffer");
  const files = stripRoot(untar(tarball));
  if (files.size === 0) throw new Error(`cmssy-io/${repo} tarball held no files`);
  return files;
}

const npmCache = new Map();
function npmPackage(name, version = "latest") {
  const key = `${name}@${version}`;
  if (!npmCache.has(key)) {
    npmCache.set(
      key,
      (async () => {
        const meta = await get(npmMetadataUrl(name, version), "json");
        if (!meta?.dist?.tarball) throw new Error(`npm returned no tarball for ${key}`);
        const files = stripRoot(untar(await get(meta.dist.tarball, "buffer")));
        return { version: meta.version, files, manifest: JSON.parse(files.get("package.json")) };
      })(),
    );
  }
  return npmCache.get(key);
}

async function inPool(items, worker) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await worker(items[index]);
      }
    }),
  );
  return results;
}

function at(page, line) {
  return `${page.path} (llms-full.txt:${page.startLine + line})`;
}

function pageOf(pages, path) {
  const page = pages.find((p) => p.path === path);
  if (!page) throw new Error(`llms-full.txt has no page ${path}`);
  return page;
}

function sourceText(files, test) {
  let out = "";
  for (const [name, text] of files) {
    if (/__tests__|\.test\.|\.spec\./.test(name)) continue;
    if (test(name)) out += `${text}\n`;
  }
  return out;
}

async function checkMcpTools(pages, mcp) {
  const problems = [];
  const manifest = JSON.parse(mcp.get("package.json"));
  const aiToolsVersion = manifest.dependencies?.["@cmssy/ai-tools"];
  if (!aiToolsVersion) throw new Error("cmssy-mcp package.json no longer depends on @cmssy/ai-tools");
  const aiTools = toolsFromAiTools((await npmPackage("@cmssy/ai-tools", aiToolsVersion.replace(/^[\^~]/, ""))).files);
  if (aiTools.size === 0) throw new Error("@cmssy/ai-tools declares no tools this check can read");
  const local = localToolFactories(mcp, aiTools);
  const serverTs = mcp.get("src/server.ts");
  if (!serverTs) throw new Error("cmssy-mcp has no src/server.ts");

  const args = catalogueArgs(mcp);
  const stdioUpload = args.filter((a) => a.file === "src/server.ts").map((a) => a.id);
  if (stdioUpload.length !== 1) throw new Error(`cmssy-mcp src/server.ts calls toolCatalogue ${stdioUpload.length} times, expected 1`);
  const stdio = resolveTools(catalogueEntries(serverTs), aiTools, local, stdioUpload);
  const hostedIds = [...args.filter((a) => a.file !== "src/server.ts").map((a) => a.id), ...registeredConstants(mcp)];
  const hosted = resolveTools(hostedIds, aiTools, local);
  if (stdio.unresolved.length || hosted.unresolved.length) {
    throw new Error(`cannot name these cmssy-mcp tools: ${[...stdio.unresolved, ...hosted.unresolved].join(", ")}`);
  }
  const hostedOnly = hosted.names.filter((n) => !stdio.names.includes(n));
  const registered = new Set([...stdio.names, ...hostedOnly]);

  const page = pageOf(pages, "/docs/api/mcp-tools");
  const listed = new Set(catalogueRows(page.body).map((r) => r.name));
  const mentionedOnPage = new Set(toolMentions(page.body, new Set([...registered].map((n) => n.split("_")[0]))).map((m) => m.name));
  for (const name of [...registered].sort()) {
    if (!listed.has(name) && !mentionedOnPage.has(name)) {
      problems.push(`/docs/api/mcp-tools does not list \`${name}\`, which cmssy-mcp registers`);
    }
  }
  for (const row of catalogueRows(page.body)) {
    if (!registered.has(row.name)) problems.push(`${at(page, row.line)} lists \`${row.name}\`, which cmssy-mcp does not register`);
  }

  const types = await npmPackage("@cmssy/types");
  const values = enumValues(types.files.get("dist/integrations.js") ?? "");
  const verbs = new Set([...registered].map((n) => n.split("_")[0]));
  for (const p of pages) {
    for (const m of toolMentions(p.body, verbs)) {
      if (!registered.has(m.name) && !values.has(m.name)) problems.push(`${at(p, m.line)} mentions \`${m.name}\`, which is no cmssy-mcp tool`);
    }
  }
  return { problems, summary: `${registered.size} MCP tools (stdio ${stdio.names.length}, hosted adds ${hostedOnly.join(", ")})` };
}

async function checkWebhooks(pages) {
  const problems = [];
  const types = await npmPackage("@cmssy/types");
  const js = types.files.get("dist/integrations.js");
  if (!js) throw new Error(`@cmssy/types@${types.version} has no dist/integrations.js`);
  const code = eventValuesFromTypes(js);
  if (code.size === 0) throw new Error(`@cmssy/types@${types.version} exports no *WebhookEventValues`);

  const page = pageOf(pages, "/docs/api/webhook-events");
  const props = declaredProperties(types.files.get("dist/integrations.d.ts") ?? "");
  const mentions = eventMentions(page.body, eventGroups(code)).filter(
    (m) => code.has(m.name) || !props.has(m.name.split(".")[1]),
  );
  const documented = new Set(mentions.map((m) => m.name));
  const reported = new Set();
  for (const m of mentions) {
    if (code.has(m.name) || reported.has(m.name)) continue;
    reported.add(m.name);
    problems.push(`${at(page, m.line)} names \`${m.name}\`, which @cmssy/types@${types.version} does not emit`);
  }
  for (const name of difference(code, documented).sort()) {
    problems.push(`/docs/api/webhook-events never names \`${name}\` (@cmssy/types@${types.version})`);
  }
  return { problems, summary: `${code.size} webhook events (@cmssy/types@${types.version})` };
}

function checkEnv(pages, sdk, mcp) {
  const problems = [];
  const known = new Set([
    ...envNames(sourceText(sdk, (n) => /^packages\/[^/]+\/(src|assets)\//.test(n))),
    ...envNames(sourceText(mcp, (n) => n.startsWith("src/"))),
  ]);
  const reported = new Set();
  for (const p of pages) {
    for (const m of envMentions(p.body)) {
      if (known.has(m.name)) continue;
      const key = `${p.path} ${m.name}`;
      if (reported.has(key)) continue;
      reported.add(key);
      problems.push(`${at(p, m.line)} names \`${m.name}\`, which neither cmssy-sdk nor cmssy-mcp reads`);
    }
  }

  const templates = envNames(sourceText(sdk, (n) => n.startsWith("packages/cli/assets/init/")));
  if (templates.size === 0) throw new Error("cmssy-sdk init templates read no CMSSY_* variable");
  const envPage = new Set(envMentions(pageOf(pages, "/docs/start/env").body).map((m) => m.name));
  for (const name of difference(templates, envPage).sort()) {
    problems.push(`/docs/start/env never names \`${name}\`, which the init templates read`);
  }
  return { problems, summary: `${known.size} CMSSY_* names in code, ${templates.size} in init templates` };
}

function checkCli(pages, sdk) {
  const problems = [];
  const indexTs = sdk.get("packages/cli/src/index.ts");
  if (!indexTs) throw new Error("cmssy-sdk has no packages/cli/src/index.ts");
  const commands = cliCommands(indexTs);
  if (commands.size === 0) throw new Error("cmssy-sdk packages/cli/src/index.ts dispatches no command this check can read");
  for (const p of pages) {
    for (const m of cliMentions(p.body)) {
      if (!commands.has(m.name)) problems.push(`${at(p, m.line)} runs \`cmssy ${m.name}\`, which the CLI does not have`);
    }
  }
  return { problems, summary: `CLI commands: ${[...commands].sort().join(", ")}` };
}

async function exportsOf(specifier) {
  const { pkg, subpath } = splitSpecifier(specifier);
  const { version, files, manifest } = await npmPackage(pkg);
  const entry = typesEntry(manifest, subpath);
  if (!entry) return { version, names: null };
  const { names, reexports } = dtsExports(files, entry);
  for (const spec of reexports) {
    if (!spec.startsWith("@cmssy/")) continue;
    for (const n of (await exportsOf(spec)).names ?? []) names.add(n);
  }
  return { version, names };
}

async function checkImports(pages) {
  const problems = [];
  const mentions = pages.flatMap((p) => importMentions(p.body).map((m) => ({ ...m, page: p })));
  const specifiers = [...new Set(mentions.map((m) => m.specifier))].sort();
  const resolved = new Map();
  for (const specifier of specifiers) {
    try {
      resolved.set(specifier, await exportsOf(specifier));
    } catch (error) {
      if (isNotOnNpm(error, splitSpecifier(specifier).pkg)) resolved.set(specifier, { version: null, names: null, missing: true });
      else throw error;
    }
  }
  for (const m of mentions) {
    const r = resolved.get(m.specifier);
    if (r.missing) {
      problems.push(`${at(m.page, m.line)} imports from \`${m.specifier}\`, which is not on npm`);
    } else if (r.names === null) {
      problems.push(`${at(m.page, m.line)} imports from \`${m.specifier}\`, which ${splitSpecifier(m.specifier).pkg}@${r.version} does not export as a subpath`);
    } else if (!r.names.has(m.name)) {
      problems.push(`${at(m.page, m.line)} imports \`${m.name}\` from \`${m.specifier}\`, which ${splitSpecifier(m.specifier).pkg}@${r.version} does not export`);
    }
  }
  const unique = [...new Set(problems)];
  return { problems: unique, summary: `${mentions.length} imported names from ${specifiers.length} entry points` };
}

function splitBolds(html) {
  const entries = boldEntries(html);
  return { bolds: entries.map((e) => e.text), leadIns: entries.map((e) => e.leadIn) };
}

let localeCache;
function localePages(pages) {
  localeCache ??= inPool(
    pages.flatMap((p) => LOCALES.map((locale) => ({ path: p.path, locale }))),
    async ({ path, locale }) => {
      let html;
      try {
        html = await get(`${SITE}${locale === "en" ? "" : `/${locale}`}${path}`);
      } catch (error) {
        if (error instanceof HttpError && error.status === 404) return { path, locale, status: 404 };
        throw error;
      }
      return {
        path,
        locale,
        headings: articleHeadings(html),
        headingCount: headingCount(html),
        fences: codeBlockCount(html),
        units: textUnits(html),
        ...splitBolds(html),
      };
    },
  ).then((results) => {
    const byPath = new Map();
    for (const r of results) {
      if (!byPath.has(r.path)) byPath.set(r.path, {});
      byPath.get(r.path)[r.locale] = r;
    }
    return byPath;
  });
  return localeCache;
}

async function checkParity(pages) {
  const byPath = await localePages(pages);
  const problems = [];
  for (const [path, byLocale] of byPath) problems.push(...parityProblems(path, byLocale));
  return { problems, summary: `${byPath.size} pages x ${LOCALES.length} locales` };
}

async function checkFallback(pages) {
  const byPath = await localePages(pages);
  const problems = [];
  let compared = 0;
  for (const [path, byLocale] of byPath) {
    const en = byLocale.en;
    if (!en || en.status) continue;
    const page = pageOf(pages, path);
    for (const locale of LOCALES) {
      const other = byLocale[locale];
      if (locale === "en" || !other || other.status) continue;
      compared += 1;
      for (const unit of fallbackUnits(en.units, other.units)) {
        const line = lineOf(page.body, unit);
        const where = line ? at(page, line) : path;
        problems.push(`${where} [${locale}] is still English: "${excerpt(unit)}"`);
      }
    }
  }
  return { problems, summary: `${compared} localized pages compared with en, text of ${FALLBACK_MIN_CHARS}+ chars` };
}

let factsCache;
function readFacts() {
  factsCache ??= readFile(FACTS, "utf8").then((text) => {
    const config = JSON.parse(text);
    if (!config.sources || !Array.isArray(config.facts) || !Array.isArray(config.notAdminLabels)) {
      throw new Error("scripts/docs-facts.json needs sources, facts and notAdminLabels");
    }
    return config;
  });
  return factsCache;
}

async function checkFacts(pages) {
  const config = await readFacts();
  const sources = {};
  for (const [name, path] of Object.entries(config.sources)) sources[name] = await get(`${API}${path}`, "json");
  const problems = [];
  for (const fact of config.facts) problems.push(...factProblems(fact, pageOf(pages, fact.page), sources, at));
  let locales = "en only";
  if (!skipParity) {
    const byPath = await localePages(pages);
    for (const fact of config.facts) {
      const byLocale = byPath.get(fact.page) ?? {};
      for (const locale of LOCALES) {
        const other = byLocale[locale];
        if (locale === "en" || !other || other.status) continue;
        problems.push(...localeFactProblems(fact, pageOf(pages, fact.page), sources, locale, other.units));
      }
    }
    locales = `${LOCALES.length} locales`;
  }
  return {
    problems,
    summary: `${config.facts.length} stated facts (${locales}) on ${new Set(config.facts.map((f) => f.page)).size} pages vs ${Object.values(config.sources).map((p) => `${API}${p}`).join(", ")}`,
  };
}

async function adminMessages(locale) {
  const url = `https://api.github.com/repos/cmssy-io/cmssy/contents/apps/frontend/messages/${locale}.json?ref=${encodeURIComponent(CMSSY_REPO_REF)}`;
  const json = await get(url, "json", {
    accept: "application/vnd.github.raw+json",
    authorization: `Bearer ${CMSSY_REPO_TOKEN}`,
    "x-github-api-version": "2022-11-28",
  });
  const messages = flattenMessages(json);
  if (messages.size === 0) throw new Error(`cmssy messages/${locale}.json@${CMSSY_REPO_REF} holds no labels`);
  return messages;
}

async function checkLabels(pages) {
  if (!CMSSY_REPO_TOKEN) {
    if (process.env.GITHUB_ACTIONS) console.log("::warning::CMSSY_REPO_TOKEN is not set: the labels check is skipped");
    return { problems: [], summary: "CMSSY_REPO_TOKEN is not set, so the private cmssy admin messages cannot be read", skipped: true };
  }
  const messages = Object.fromEntries(await Promise.all(LOCALES.map(async (l) => [l, await adminMessages(l)])));
  const { notAdminLabels } = await readFacts();
  const byPath = await localePages(pages);
  const problems = [];
  let bolds = 0;
  let unaligned = 0;
  for (const [path, byLocale] of byPath) {
    const en = byLocale.en;
    if (!en || en.status) continue;
    const page = pageOf(pages, path);
    const scoped = notAdminLabels.filter((entry) => !entry.page || entry.page === path);
    const pathsOnly = scoped.some((entry) => !entry.bold);
    const ignore = new Set(scoped.filter((entry) => entry.bold).map((entry) => entry.bold));
    const literals = codeLiterals(page.body);
    for (const locale of LOCALES) {
      const other = byLocale[locale];
      if (!other || other.status) continue;
      bolds += other.bolds.length;
      if (locale !== "en" && other.bolds.length !== en.bolds.length) unaligned += 1;
      for (const p of labelProblems({ path, locale, enBolds: en.bolds, localeBolds: other.bolds, en: messages.en, messages: messages[locale], ignore, literals, leadIns: en.leadIns, pathsOnly })) {
        const line = p.enBold ? lineOf(page.body, p.enBold, { bold: true }) : null;
        problems.push(`${line ? at(page, line) : path} ${p.message}`);
      }
    }
  }
  return {
    problems,
    summary: `${bolds} bold strings vs cmssy apps/frontend/messages/*.json@${CMSSY_REPO_REF}; ${unaligned} page/locale pairs with a different bold count than en only had menu paths checked`,
  };
}

async function run() {
  const [llms, sdk, mcp] = await Promise.all([
    get(`${SITE}/llms-full.txt`),
    githubRepo("cmssy-sdk"),
    githubRepo("cmssy-mcp"),
  ]);
  const pages = splitLlmsFull(llms).filter((p) => p.path === "/docs" || p.path.startsWith("/docs/"));
  if (pages.length < 10) throw new Error(`llms-full.txt holds only ${pages.length} docs pages`);

  const checks = [
    ["mcp-tools", () => checkMcpTools(pages, mcp)],
    ["webhooks", () => checkWebhooks(pages)],
    ["env", () => checkEnv(pages, sdk, mcp)],
    ["cli", () => checkCli(pages, sdk)],
    ["imports", () => checkImports(pages)],
    ["numbers", () => checkFacts(pages)],
  ];
  if (!skipParity) {
    checks.push(["parity", () => checkParity(pages)]);
    checks.push(["fallback", () => checkFallback(pages)]);
    checks.push(["labels", () => checkLabels(pages)]);
  }

  const report = [];
  for (const [name, check] of checks) {
    try {
      const { problems, summary, skipped } = await check();
      report.push({ check: name, summary, problems, ...(skipped ? { skipped } : {}) });
    } catch (error) {
      report.push({ check: name, summary: error.message, problems: [], error: true });
    }
  }
  return { pages: pages.length, report };
}

let result;
try {
  result = await run();
} catch (error) {
  console.error(`Docs drift check failed: ${error.message}`);
  process.exit(EXIT_CHECK_ITSELF_FAILED);
}

const total = result.report.reduce((n, r) => n + r.problems.length, 0);
if (asJson) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`Checked ${result.pages} docs pages on ${SITE} against cmssy-sdk, cmssy-mcp, npm, ${API} and the cmssy admin labels.\n`);
  for (const r of result.report) {
    console.log(`${r.error ? "ERROR" : r.skipped ? "skip " : r.problems.length === 0 ? "ok   " : "DRIFT"} ${r.check}: ${r.summary}`);
    for (const p of r.problems) console.log(`      ${p}`);
  }
  console.log(total === 0 ? "\nThe public docs match the code." : `\n${total} problem(s): ${DRIFT_MARKER}.`);
}

const failed = result.report.filter((r) => r.error).map((r) => r.check);
if (failed.length) {
  console.error(`Docs drift check failed: ${failed.join(", ")} could not run; the other checks are reported above`);
  process.exitCode = EXIT_CHECK_ITSELF_FAILED;
} else {
  process.exitCode = total === 0 ? EXIT_CURRENT : EXIT_PROBLEM_FOUND;
}
