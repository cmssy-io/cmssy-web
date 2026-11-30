import { gunzipSync } from "node:zlib";

export const LOCALES = ["en", "pl", "de", "fr", "es"];

export function untar(gzipped) {
  const tar = gunzipSync(gzipped);
  const files = new Map();
  let offset = 0;
  let longName = null;
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    const field = (start, length) =>
      header
        .subarray(start, start + length)
        .toString("utf8")
        .replace(/\0.*$/s, "");
    const size = parseInt(field(124, 12).trim() || "0", 8);
    const type = field(156, 1) || "0";
    const prefix = field(345, 155);
    const body = tar.subarray(offset + 512, offset + 512 + size);
    offset += 512 + Math.ceil(size / 512) * 512;

    if (type === "L") {
      longName = body.toString("utf8").replace(/\0.*$/s, "");
      continue;
    }
    if (type === "x") {
      const path = body.toString("utf8").match(/\d+ path=([^\n]*)\n/);
      if (path) longName = path[1];
      continue;
    }
    if (type === "g") continue;
    const name = longName ?? (prefix ? `${prefix}/${field(0, 100)}` : field(0, 100));
    longName = null;
    if (type === "0" || type === "\0") files.set(name, body.toString("utf8"));
  }
  return files;
}

export function stripRoot(files) {
  const out = new Map();
  for (const [name, text] of files) out.set(name.replace(/^[^/]+\//, ""), text);
  return out;
}

export function splitLlmsFull(text) {
  const pages = [];
  const pattern = /^---\n((?:[A-Za-z_]+: [^\n]*\n)+)---\n/gm;
  const heads = [...text.matchAll(pattern)].filter((m) => /^url: /m.test(m[1]));
  const urls = (text.match(/^url: https?:\/\/\S+$/gm) ?? []).length;
  if (heads.length !== urls) {
    throw new Error(`llms-full.txt has ${urls} url: lines but ${heads.length} readable page frontmatters`);
  }
  heads.forEach((head, index) => {
    const url = head[1].match(/^url: (\S+)/m)[1];
    const lang = head[1].match(/^lang: (\S+)/m)?.[1] ?? "en";
    const start = head.index + head[0].length;
    const end = index + 1 < heads.length ? heads[index + 1].index : text.length;
    const startLine = text.slice(0, start).split("\n").length - 1;
    pages.push({ url, path: new URL(url).pathname, lang, startLine, body: text.slice(start, end) });
  });
  return pages;
}

export function codeOf(markdown) {
  const fences = [];
  const prose = [];
  const lines = markdown.split("\n");
  let open = null;
  let lineNo = 0;
  for (const line of lines) {
    lineNo += 1;
    const marker = line.match(/^\s*(`{3,}|~{3,})(\S*)/);
    if (open) {
      if (marker && marker[1][0] === open.marker[0] && marker[1].length >= open.marker.length && !marker[2]) {
        fences.push(open);
        open = null;
      } else {
        open.lines.push({ text: line, line: lineNo });
      }
      continue;
    }
    if (marker) {
      open = { marker: marker[1], lang: marker[2], line: lineNo, lines: [] };
      continue;
    }
    prose.push({ text: line, line: lineNo });
  }
  if (open) fences.push(open);

  const inline = [];
  for (const { text, line } of prose) {
    for (const match of text.matchAll(/(`+)([^`]+?)\1/g)) {
      inline.push({ text: match[2].trim(), line });
    }
  }
  return {
    fences: fences.map((f) => ({
      lang: f.lang,
      line: f.line,
      text: f.lines.map((l) => l.text).join("\n"),
      lines: f.lines,
    })),
    inline,
    prose,
  };
}

export function snippetsOf(markdown) {
  const { fences, inline } = codeOf(markdown);
  const out = [...inline];
  for (const fence of fences) out.push(...fence.lines);
  return out;
}

const TOOL_SHAPE = /^[a-z]+(?:_[a-z]+)+$/;

export function toolMentions(markdown, verbs) {
  const found = [];
  for (const { text, line } of codeOf(markdown).inline) {
    if (!TOOL_SHAPE.test(text)) continue;
    if (!verbs.has(text.split("_")[0])) continue;
    found.push({ name: text, line });
  }
  return found;
}

export function toolsFromAiTools(files) {
  const map = new Map();
  for (const [name, text] of files) {
    if (!/\/tools\/[^/]+\.js$/.test(name)) continue;
    for (const m of text.matchAll(/export const (\w+) = \{\s*name: "([a-z_]+)"/g)) {
      map.set(m[1], m[2]);
    }
  }
  return map;
}

export function localToolFactories(files) {
  const map = new Map();
  for (const [name, text] of files) {
    if (!/^src\/[^/]+\.ts$/.test(name)) continue;
    for (const m of text.matchAll(/export function (create\w+Tool)\b[\s\S]*?\bname: "([a-z_]+)"/g)) {
      map.set(m[1], m[2]);
    }
    for (const m of text.matchAll(/(?:export )?const ([A-Z][A-Z0-9_]*_TOOL) = "([a-z_]+)"/g)) {
      map.set(m[1], m[2]);
    }
  }
  return map;
}

function stripTsComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

export function catalogueEntries(serverTs) {
  const start = serverTs.indexOf("export function toolCatalogue");
  if (start < 0) throw new Error("cmssy-mcp src/server.ts has no toolCatalogue function");
  const open = serverTs.indexOf("return [", start);
  const close = serverTs.indexOf("];", open);
  if (open < 0 || close < 0) throw new Error("cmssy-mcp toolCatalogue returns no array literal");
  const body = stripTsComments(serverTs.slice(open + "return [".length, close));
  const entries = [];
  for (const raw of body.split(",")) {
    const entry = raw.trim();
    if (!entry) continue;
    const m = entry.match(/^(\w+)(\([^)]*\))?(?:\s+as\s+\w+)?$/);
    if (!m) throw new Error(`cmssy-mcp toolCatalogue has an entry this check cannot read: ${entry}`);
    entries.push(m[1]);
  }
  return entries;
}

export function catalogueArgs(files) {
  const args = [];
  for (const [name, text] of files) {
    if (!/^src\/[^/]+\.ts$/.test(name)) continue;
    for (const m of text.matchAll(/toolCatalogue\(\s*\w+\s*,\s*(\w+)/g)) args.push({ file: name, id: m[1] });
  }
  return args;
}

export function registeredConstants(files) {
  const names = [];
  for (const [name, text] of files) {
    if (!/^src\/[^/]+\.ts$/.test(name)) continue;
    for (const m of text.matchAll(/registerTool\(\s*([A-Z][A-Z0-9_]*|"[a-z_]+")/g)) names.push(m[1]);
  }
  return names;
}

export function resolveTools(entries, aiTools, local, uploadIdentifiers = []) {
  const names = [];
  const unresolved = [];
  for (const entry of entries) {
    const candidates = entry === "uploadTool" ? uploadIdentifiers : [entry];
    let hit = false;
    for (const id of candidates) {
      const name = aiTools.get(id) ?? local.get(id) ?? (id.startsWith('"') ? id.slice(1, -1) : undefined);
      if (name) {
        names.push(name);
        hit = true;
      }
    }
    if (!hit) unresolved.push(entry);
  }
  return { names: [...new Set(names)], unresolved };
}

export function catalogueRows(markdown) {
  const rows = [];
  markdown.split("\n").forEach((text, index) => {
    const m = text.match(/^- `([a-z_]+)` \(/);
    if (m) rows.push({ name: m[1], line: index + 1 });
  });
  return rows;
}

export function declaredProperties(dts) {
  return new Set([...dts.matchAll(/^\s+(?:readonly\s+)?([A-Za-z_$][\w$]*)\??:/gm)].map((m) => m[1]));
}

export function enumValues(js) {
  const values = new Set();
  for (const m of js.matchAll(/export const \w+Values = \[([^\]]*)\]/g)) {
    for (const v of m[1].matchAll(/"([^"]+)"/g)) values.add(v[1]);
  }
  return values;
}

export function eventGroups(events) {
  return new Set([...events].map((name) => name.split(".")[0]));
}

export function eventMentions(markdown, groups) {
  const EVENT = new RegExp(`^(${[...groups].join("|")})\\.([a-z_]+(?:\\|[a-z_]+)*)$`);
  const found = [];
  for (const { text, line } of codeOf(markdown).inline) {
    const m = text.match(EVENT);
    if (!m) continue;
    for (const action of m[2].split("|")) found.push({ name: `${m[1]}.${action}`, line });
  }
  return found;
}

export function eventValuesFromTypes(js) {
  const names = new Set();
  for (const m of js.matchAll(/export const \w+WebhookEventValues = \[([^\]]*)\]/g)) {
    for (const v of m[1].matchAll(/"([a-z_]+\.[a-z_]+)"/g)) names.add(v[1]);
  }
  return names;
}

const ENV = /\b(?:[A-Z][A-Z0-9]*_)*?CMSSY_[A-Z][A-Z0-9_]*[A-Z0-9]\b/g;

export function envMentions(text) {
  const found = [];
  text.split("\n").forEach((line, index) => {
    for (const m of line.matchAll(ENV)) found.push({ name: m[0], line: index + 1 });
  });
  return found;
}

export function envNames(text) {
  return new Set(text.match(ENV) ?? []);
}

const CLI = /(?:^|&&\s*|;\s*|\|\s*)(?:(?:npx|bunx|yarn|pnpm(?:\s+(?:exec|dlx))?)\s+(?:-y\s+)?)?(?:@cmssy\/cli(?:@[\w.-]+)?|cmssy)\s+([a-z][a-z-]*)(?=$|[\s`'"])/g;

export function cliMentions(markdown) {
  const found = [];
  for (const { text, line } of snippetsOf(markdown)) {
    const command = text.replace(/^\s*\$\s+/, "");
    for (const m of command.matchAll(CLI)) found.push({ name: m[1], line });
  }
  return found;
}

export function cliCommands(indexTs) {
  const names = new Set();
  for (const m of indexTs.matchAll(/command === "([a-z][a-z-]*)"/g)) names.add(m[1]);
  return names;
}

export function importMentions(markdown) {
  const found = [];
  for (const fence of codeOf(markdown).fences) {
    const pattern = /import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["'](@cmssy\/[a-z-]+(?:\/[\w/-]+)?)["']/g;
    for (const m of fence.text.matchAll(pattern)) {
      const before = fence.text.slice(0, m.index).split("\n").length;
      const line = fence.lines[before - 1]?.line ?? fence.line;
      for (const raw of m[1].split(",")) {
        const name = raw.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0].trim();
        if (name) found.push({ name, specifier: m[2], line });
      }
    }
  }
  return found;
}

export function splitSpecifier(specifier) {
  const [scope, name, ...rest] = specifier.split("/");
  return { pkg: `${scope}/${name}`, subpath: rest.length ? `./${rest.join("/")}` : "." };
}

export function typesEntry(manifest, subpath) {
  const target = manifest.exports?.[subpath];
  const pick = (node) => {
    if (!node) return undefined;
    if (typeof node === "string") return node.endsWith(".d.ts") ? node : undefined;
    return pick(node.import) ?? pick(node.types) ?? pick(node.default);
  };
  const found = pick(target);
  if (found) return found.replace(/^\.\//, "");
  if (subpath === "." && manifest.types) return manifest.types.replace(/^\.\//, "");
  return undefined;
}

function resolveRelative(from, spec, files) {
  const base = from.split("/").slice(0, -1);
  for (const part of spec.split("/")) {
    if (part === "." || part === "") continue;
    if (part === "..") base.pop();
    else base.push(part);
  }
  const joined = base.join("/");
  const stem = joined.replace(/\.(m|c)?js$/, "");
  for (const candidate of [`${stem}.d.ts`, `${stem}.d.mts`, `${stem}/index.d.ts`, joined]) {
    if (files.has(candidate)) return candidate;
  }
  return undefined;
}

export function dtsExports(files, entry, seen = new Set(), names = new Set(), reexports = []) {
  if (seen.has(entry)) return { names, reexports };
  seen.add(entry);
  const text = files.get(entry);
  if (text === undefined) throw new Error(`missing declaration file ${entry}`);

  for (const m of text.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
    for (const raw of m[1].split(",")) {
      const part = raw.trim().replace(/^type\s+/, "");
      if (!part) continue;
      const alias = part.split(/\s+as\s+/);
      names.add((alias[1] ?? alias[0]).trim());
    }
  }
  for (const m of text.matchAll(/export\s+(?:declare\s+)?(?:abstract\s+)?(?:const|let|var|function|class|interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)/g)) {
    names.add(m[1]);
  }
  for (const m of text.matchAll(/export\s+\*\s+as\s+([A-Za-z_$][\w$]*)\s+from/g)) names.add(m[1]);
  for (const m of text.matchAll(/export\s+\*\s+from\s+["']([^"']+)["']/g)) {
    const spec = m[1];
    if (!spec.startsWith(".")) {
      reexports.push(spec);
      continue;
    }
    const inner = resolveRelative(entry, spec, files);
    if (!inner) throw new Error(`${entry} re-exports ${spec}, which the package does not ship`);
    dtsExports(files, inner, seen, names, reexports);
  }
  return { names, reexports };
}

export function articleHeadings(html) {
  const ids = [];
  for (const m of html.matchAll(/<h([23])\b[^>]*\sid="([^"]+)"/g)) ids.push(`h${m[1]}#${m[2]}`);
  return ids;
}

export function headingCount(html) {
  return (html.match(/<h[23][\s>]/g) ?? []).length;
}

export function codeBlockCount(html) {
  return (html.match(/<figure class="cb[\s"]/g) ?? []).length;
}

export function parityProblems(path, byLocale) {
  const problems = [];
  for (const locale of LOCALES) {
    if (byLocale[locale]?.status) problems.push(`${path} [${locale}] answers ${byLocale[locale].status}`);
  }
  const en = byLocale.en;
  if (!en || en.status) return problems;
  for (const locale of LOCALES) {
    if (locale === "en") continue;
    const other = byLocale[locale];
    if (!other || other.status) continue;
    const a = en.headings.join(" ");
    const b = other.headings.join(" ");
    if (a !== b) {
      const missing = en.headings.filter((h) => !other.headings.includes(h));
      const extra = other.headings.filter((h) => !en.headings.includes(h));
      const detail = [
        missing.length ? `missing ${missing.join(", ")}` : "",
        extra.length ? `extra ${extra.join(", ")}` : "",
        !missing.length && !extra.length ? "same ids in a different order" : "",
      ]
        .filter(Boolean)
        .join("; ");
      problems.push(`${path} [${locale}] headings differ from en: ${detail}`);
    }
    if (en.headingCount !== other.headingCount) {
      problems.push(`${path} [${locale}] has ${other.headingCount} h2/h3 headings, en has ${en.headingCount}`);
    }
    if (en.fences !== other.fences) {
      problems.push(`${path} [${locale}] has ${other.fences} code blocks, en has ${en.fences}`);
    }
  }
  return problems;
}

export function difference(a, b) {
  return [...a].filter((x) => !b.has(x));
}

export class HttpError extends Error {
  constructor(url, status) {
    super(`${url} answered ${status}`);
    this.url = url;
    this.status = status;
  }
}

export function npmMetadataUrl(pkg, version = "latest") {
  return `https://registry.npmjs.org/${pkg}/${version}`;
}

export function isNotOnNpm(error, pkg) {
  return error instanceof HttpError && error.status === 404 && error.url === npmMetadataUrl(pkg);
}

export const DRIFT_MARKER = "the public docs drifted from the code";
