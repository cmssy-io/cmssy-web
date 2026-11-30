import {
  LOCALES,
  articleHeadings,
  catalogueArgs,
  catalogueEntries,
  catalogueRows,
  declaredProperties,
  enumValues,
  DRIFT_MARKER,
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
const TIMEOUT_MS = 30_000;
const CONCURRENCY = 6;
const asJson = process.argv.includes("--json");
const skipParity = process.argv.includes("--skip-parity");

async function fetchOnce(url, as) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "user-agent": "cmssy-docs-drift-check" },
    });
    if (!res.ok) throw new HttpError(url, res.status);
    if (as === "buffer") return Buffer.from(await res.arrayBuffer());
    if (as === "json") return await res.json();
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function get(url, as = "text") {
  try {
    return await fetchOnce(url, as);
  } catch (first) {
    if (first instanceof HttpError && first.status === 404) throw first;
    try {
      return await fetchOnce(url, as);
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
  const local = localToolFactories(mcp);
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

async function checkParity(pages) {
  const jobs = pages.flatMap((p) => LOCALES.map((locale) => ({ path: p.path, locale })));
  const results = await inPool(jobs, async ({ path, locale }) => {
    let html;
    try {
      html = await get(`${SITE}${locale === "en" ? "" : `/${locale}`}${path}`);
    } catch (error) {
      if (error instanceof HttpError && error.status === 404) return { path, locale, status: 404 };
      throw error;
    }
    return { path, locale, headings: articleHeadings(html), headingCount: headingCount(html), fences: codeBlockCount(html) };
  });
  const byPath = new Map();
  for (const r of results) {
    if (!byPath.has(r.path)) byPath.set(r.path, {});
    byPath.get(r.path)[r.locale] = r;
  }
  const problems = [];
  for (const [path, byLocale] of byPath) problems.push(...parityProblems(path, byLocale));
  return { problems, summary: `${byPath.size} pages x ${LOCALES.length} locales` };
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
  ];
  if (!skipParity) checks.push(["parity", () => checkParity(pages)]);

  const report = [];
  for (const [name, check] of checks) {
    const { problems, summary } = await check();
    report.push({ check: name, summary, problems });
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
  console.log(`Checked ${result.pages} docs pages on ${SITE} against cmssy-sdk, cmssy-mcp and npm.\n`);
  for (const r of result.report) {
    console.log(`${r.problems.length === 0 ? "ok  " : "DRIFT"} ${r.check}: ${r.summary}`);
    for (const p of r.problems) console.log(`      ${p}`);
  }
  console.log(total === 0 ? "\nThe public docs match the code." : `\n${total} problem(s): ${DRIFT_MARKER}.`);
}

process.exitCode = total === 0 ? EXIT_CURRENT : EXIT_PROBLEM_FOUND;
