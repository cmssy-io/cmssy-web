import { gunzipSync } from "node:zlib";
import ts from "typescript";

export const LOCALES = ["en", "pl"];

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

export function localToolFactories(files, aiTools) {
  const map = new Map();
  const program = catalogueProgram(files);
  const checker = program.getTypeChecker();
  for (const source of program.getSourceFiles()) {
    const module = checker.getSymbolAtLocation(source);
    for (const exported of module ? checker.getExportsOfModule(module) : []) {
      const target = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
      const factory = target.valueDeclaration;
      if (!factory || !ts.isFunctionDeclaration(factory)) continue;
      const returned = factory.body?.statements.find(ts.isReturnStatement);
      const id = toolId(returned?.expression, (identifier) => aiToolsImport(checker, identifier));
      const tool = id?.startsWith('"') ? JSON.parse(id) : aiTools.get(id);
      if (tool) map.set(exported.name, tool);
    }
  }
  for (const [name, text] of files) {
    if (!/^src\/[^/]+\.ts$/.test(name)) continue;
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

function unwrapExpression(node) {
  while (node && (ts.isAsExpression(node) || ts.isParenthesizedExpression(node) || ts.isSatisfiesExpression(node) || ts.isNonNullExpression(node))) {
    node = node.expression;
  }
  return node;
}

// Type-check the downloaded modules in memory. Resolve aliases and shadowing
// against the real declaration without importing code or reading local modules.
function catalogueProgram(files) {
  const sources = new Map();
  for (const [file, text] of files) {
    if (/^src\/[^/]+\.ts$/.test(file)) sources.set(file, ts.createSourceFile(file, text, ts.ScriptTarget.Latest));
  }
  const options = { noLib: true, types: [], moduleResolution: ts.ModuleResolutionKind.Bundler, module: ts.ModuleKind.ESNext };
  const host = {
    getSourceFile: (file) => sources.get(file),
    getDefaultLibFileName: () => "",
    getCurrentDirectory: () => "",
    getCanonicalFileName: (file) => file,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => "\n",
    fileExists: (file) => sources.has(file),
    readFile: (file) => sources.get(file)?.text,
  };
  return ts.createProgram([...sources.keys()], options, host);
}

function referencedSymbol(checker, callee) {
  // For a computed property, look up the property on its owner, not the key variable.
  if (ts.isElementAccessExpression(callee)) {
    const key = checker.getTypeAtLocation(callee.argumentExpression);
    if (key.isStringLiteral()) return checker.getTypeAtLocation(callee.expression).getProperty(key.value);
    return;
  }
  const symbol = checker.getSymbolAtLocation(callee);
  const binding = symbol?.valueDeclaration;
  if (binding && ts.isBindingElement(binding) && ts.isObjectBindingPattern(binding.parent)) {
    const declaration = binding.parent.parent;
    if (!ts.isVariableDeclaration(declaration) || !(declaration.parent.flags & ts.NodeFlags.Const)) return;
    if (binding.dotDotDotToken || binding.initializer) return;
    const property = binding.propertyName ?? binding.name;
    if (ts.isComputedPropertyName(property)) {
      const key = checker.getTypeAtLocation(property.expression);
      if (key.isStringLiteral()) return checker.getTypeAtLocation(binding.parent).getProperty(key.value);
      return;
    }
    if (ts.isIdentifier(property) || ts.isStringLiteralLike(property)) {
      return checker.getTypeAtLocation(binding.parent).getProperty(property.text);
    }
    return;
  }
  return symbol;
}

// Compare values rather than call signatures. Overloads have one symbol,
// while a different function typed as typeof toolCatalogue has its own.
function calleeSymbol(checker, expression) {
  const seen = new Set();
  while (expression) {
    let symbol = referencedSymbol(checker, unwrapExpression(expression));
    if (!symbol) return;
    if (symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
    if (seen.has(symbol)) return;
    seen.add(symbol);
    const declaration = symbol.valueDeclaration;
    if (!declaration || !ts.isVariableDeclaration(declaration) || !(declaration.parent.flags & ts.NodeFlags.Const)) return symbol;
    expression = declaration.initializer;
  }
}

function aiToolsImport(checker, identifier) {
  const specifier = checker.getSymbolAtLocation(identifier)?.declarations?.[0];
  if (!specifier || !ts.isImportSpecifier(specifier)) return;
  if (specifier.parent.parent.parent.moduleSpecifier.text !== "@cmssy/ai-tools") return;
  return (specifier.propertyName ?? specifier.name).text;
}

// A tool may spread a shared one and override its public name.
// Only trust names we can determine without executing the downloaded source.
function toolId(node, nameOf = (identifier) => identifier.text) {
  const argument = unwrapExpression(node);
  if (!argument) return;
  if (ts.isIdentifier(argument)) return nameOf(argument);
  if (!ts.isObjectLiteralExpression(argument)) return;
  const [base] = argument.properties;
  const inherits = base && ts.isSpreadAssignment(base) && ts.isIdentifier(base.expression);
  let id = inherits ? nameOf(base.expression) : undefined;
  for (const property of inherits ? argument.properties.slice(1) : argument.properties) {
    if (ts.isSpreadAssignment(property) || ts.isComputedPropertyName(property.name)) return;
    if (property.name.text !== "name") continue;
    if (!ts.isPropertyAssignment(property) || !ts.isStringLiteralLike(property.initializer)) return;
    id = JSON.stringify(property.initializer.text);
  }
  return id;
}

export function catalogueArgs(files) {
  const args = [];
  const program = catalogueProgram(files);
  const checker = program.getTypeChecker();
  const declaration = program.getSourceFile("src/server.ts")?.statements.find(
    (statement) => ts.isFunctionDeclaration(statement) && statement.name?.text === "toolCatalogue",
  );
  const catalogue = declaration && checker.getSymbolAtLocation(declaration.name);
  if (!catalogue) throw new Error("Cannot find toolCatalogue declaration in src/server.ts");
  for (const source of program.getSourceFiles()) {
    const file = source.fileName;
    ts.forEachChild(source, function visit(node) {
      if (ts.isCallExpression(node) && calleeSymbol(checker, node.expression) === catalogue) {
        const id = toolId(node.arguments[1]);
        if (!id) throw new Error(`Cannot resolve toolCatalogue upload argument in ${file}`);
        args.push({ file, id });
      }
      ts.forEachChild(node, visit);
    });
  }
  const hosted = "src/hosted-server.ts";
  if (files.has(hosted) && !args.some((arg) => arg.file === hosted) && !registeredConstants([[hosted, files.get(hosted)]]).length) {
    throw new Error(`Cannot find toolCatalogue call in ${hosted}`);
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

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name) => {
    if (name[0] === "#") {
      const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return Number.isFinite(code) && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return ENTITIES[name.toLowerCase()] ?? whole;
  });
}

export function articleHtml(html) {
  const start = html.indexOf("<article");
  const end = html.indexOf("</article>", start);
  if (start < 0 || end < 0) return "";
  return html.slice(start, end);
}

function inlineText(fragment) {
  return decodeEntities(fragment.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
}

const BLOCK_TAG = /<\/?(?:p|li|td|th|h[1-6]|ul|ol|tr|thead|tbody|table|div|header|blockquote|figure|figcaption|br|hr|details|summary|dt|dd)\b[^>]*>/gi;

export function textUnits(html) {
  const body = articleHtml(html)
    .replace(/<figure class="cb[\s"][\s\S]*?<\/figure>/g, "\n")
    .replace(/<pre\b[\s\S]*?<\/pre>/g, "\n")
    .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, " ")
    .replace(BLOCK_TAG, "\n");
  return body
    .split("\n")
    .map(inlineText)
    .filter(Boolean);
}

export const KEEP_ENGLISH = [
  "cmssy",
  "block instances",
  "block instance",
  "block registry",
  "layout regions",
  "layout region",
  "Delivery API",
  "API tokens",
  "API token",
  "workspaces",
  "workspace",
  "webhooks",
  "webhook",
  "records",
  "record",
  "models",
  "model",
  "drafts",
  "draft",
  "blocks",
  "block",
  "registry",
  "proxy",
  "cache",
  "locales",
  "locale",
  "loaders",
  "loader",
  "SDK",
  "MCP",
  "CLI",
  "GraphQL",
  "Next.js",
  "React",
  "TypeScript",
  "JavaScript",
  "Node.js",
  "Vercel",
  "GitHub",
  "Stripe",
  "Anthropic",
  "OpenAI",
  "Google",
  "Groq",
  "Mistral",
  "Claude",
  "Cursor",
  "SSO",
  "SAML",
  "OIDC",
  "CDN",
  "URL",
  "URLs",
  "HTTP",
  "HTTPS",
  "JSON",
  "CSV",
  "XLSX",
  "page types",
  "page type",
  "block manifest",
  "Claude Code",
  "React Router",
  "Astro",
  "deploy",
];

const KEEP_PATTERN = new RegExp(
  `\\b(?:${[...KEEP_ENGLISH].sort((a, b) => b.length - a.length).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`,
  "gi",
);

export const FALLBACK_MIN_CHARS = 25;

export function translatableRest(text) {
  return text
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/\b[\w.-]+\.(?:com|io|dev|net|org|json|ts|tsx|js|mjs|md)\b/g, " ")
    .replace(/@?[\w-]+\/[\w./-]+/g, " ")
    .replace(KEEP_PATTERN, " ")
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, " ")
    .replace(/\b\w+(?:[_.]\w+)+\b/g, " ")
    .replace(/\b[a-z]+[A-Z]\w*\b/g, " ")
    .replace(/[^\p{L}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function looksTranslatable(text) {
  if (text.length < FALLBACK_MIN_CHARS) return false;
  const rest = translatableRest(text);
  if (rest.length < FALLBACK_MIN_CHARS) return false;
  return rest.split(" ").filter((word) => word.length >= 3).length >= 4;
}

export function fallbackUnits(enUnits, localeUnits) {
  const en = new Set(enUnits.filter(looksTranslatable));
  const seen = new Set();
  const out = [];
  for (const unit of localeUnits) {
    if (!en.has(unit) || seen.has(unit)) continue;
    seen.add(unit);
    out.push(unit);
  }
  return out;
}

function plainMarkdown(line) {
  return line
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`]+/g, "")
    .replace(/^\s*(?:[-*+]|\d+\.|#{1,6}|>)\s+/, "")
    .replace(/\s+/g, " ");
}

export function lineOf(markdown, text, { bold = false } = {}) {
  const probe = text.replace(/\s+/g, " ").slice(0, 40);
  const lines = markdown.split("\n");
  if (bold) {
    const index = lines.findIndex((line) => line.includes(`**${text}**`));
    if (index >= 0) return index + 1;
  }
  for (let i = 0; i < lines.length; i++) {
    if (plainMarkdown(lines[i]).includes(probe)) return i + 1;
  }
  return null;
}

export function excerpt(text, max = 80) {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

export function boldTexts(html) {
  return boldEntries(html).map((entry) => entry.text);
}

export function boldEntries(html) {
  const article = articleHtml(html);
  const out = [];
  for (const m of article.matchAll(/<strong\b[^>]*>([\s\S]*?)<\/strong>/g)) {
    const text = inlineText(m[1]);
    if (!text) continue;
    const before = article.slice(Math.max(0, m.index - 12), m.index);
    const after = article.slice(m.index + m[0].length, m.index + m[0].length + 1);
    out.push({ text, leadIn: /<(?:li|p|td)>$/.test(before) && after === ":" });
  }
  return out;
}

export const LABEL_PATH = /\s+(?:→|->|>)\s+/;

export function labelSegments(bold) {
  return bold.split(LABEL_PATH).map((s) => s.trim()).filter(Boolean);
}

export function flattenMessages(json, prefix = "", out = new Map()) {
  for (const [key, value] of Object.entries(json ?? {})) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object") flattenMessages(value, path, out);
    else if (typeof value === "string") out.set(path, value);
  }
  return out;
}

export function keysByValue(messages) {
  const index = new Map();
  for (const [key, value] of messages) {
    const trimmed = value.trim();
    if (!index.has(trimmed)) index.set(trimmed, []);
    index.get(trimmed).push(key);
  }
  return index;
}

function looksLikeLabel(text) {
  return /^\p{Lu}/u.test(text) && text.length <= 60 && !/[.:;!?]$/.test(text);
}

function keptEnglish(text) {
  return translatableRest(text).length === 0;
}

export function codeLiterals(markdown) {
  const out = new Set();
  for (const fence of codeOf(markdown).fences) {
    for (const m of fence.text.matchAll(/(["'`])([^"'`\n]+)\1/g)) out.add(m[2]);
  }
  return out;
}

function sameStem(a, b) {
  if (a === b) return true;
  let common = 0;
  while (common < a.length && common < b.length && a[common] === b[common]) common += 1;
  return common >= 4 && common >= Math.max(a.length, b.length) - 3;
}

function sameWord(written, expected) {
  const a = written.toLowerCase();
  const b = expected.toLowerCase();
  if (a.includes(b)) return true;
  const wa = a.split(/\s+/);
  const wb = b.split(/\s+/);
  return wa.length === wb.length && wa.every((word, i) => sameStem(word, wb[i]));
}

export function labelProblems({ path, locale, enBolds, localeBolds, en, messages, ignore = new Set(), literals = new Set(), leadIns = [], pathsOnly = false }) {
  const problems = [];
  const enIndex = keysByValue(en);
  const localeValues = new Set([...messages.values()].map((v) => v.trim()));
  const aligned = enBolds.length === localeBolds.length;
  const reported = new Set();

  localeBolds.forEach((bold, index) => {
    const segments = labelSegments(bold);
    if (segments.length < 2 || ignore.has(bold)) return;
    const enBold = aligned ? enBolds[index] : undefined;
    if (locale !== "en" && (enBold === bold || ignore.has(enBold))) return;
    for (const segment of segments) {
      if (localeValues.has(segment) || reported.has(bold)) continue;
      reported.add(bold);
      problems.push({ enBold: enBold ?? (locale === "en" ? bold : undefined), message: `[${locale}] quotes **${bold}**, but "${segment}" is no label in messages/${locale}.json` });
    }
  });
  if (locale === "en" || !aligned || pathsOnly) return problems;

  enBolds.forEach((enBold, index) => {
    if (ignore.has(enBold) || leadIns[index] || reported.has(localeBolds[index])) return;
    const enSegments = labelSegments(enBold);
    const localeSegments = labelSegments(localeBolds[index]);
    enSegments.forEach((segment, position) => {
      if (!looksLikeLabel(segment) || keptEnglish(segment) || literals.has(segment) || ignore.has(segment)) return;
      const keys = enIndex.get(segment);
      if (!keys) return;
      const expected = [...new Set(keys.map((k) => messages.get(k)?.trim()).filter(Boolean))];
      if (expected.length === 0) return;
      const written = enSegments.length === localeSegments.length ? localeSegments[position] : localeBolds[index];
      if (!/^\p{Lu}/u.test(written) && written !== segment) return;
      if (expected.some((value) => sameWord(written, value))) return;
      const nearby = [-2, -1, 1, 2]
        .map((offset) => enBolds[index + offset])
        .filter(Boolean)
        .flatMap((other) => (enIndex.get(other) ?? []).map((k) => messages.get(k)?.trim()).filter(Boolean));
      if (nearby.some((value) => sameWord(written, value))) return;
      const key = `${segment} ${written}`;
      if (reported.has(key)) return;
      reported.add(key);
      problems.push({
        enBold,
        message: `[${locale}] writes **${written}** where messages/${locale}.json labels en **${segment}** as ${expected.map((v) => `**${v}**`).join(" or ")} (${keys.slice(0, 2).join(", ")}${keys.length > 2 ? ", …" : ""})`,
      });
    });
  });
  return problems;
}

const NUMBER_WORDS = new Map(
  ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"].map((w, i) => [w, i]),
);

export function parseStated(raw) {
  const text = raw.trim().toLowerCase();
  if (text === "unlimited") return null;
  if (text === "yes") return true;
  if (text === "no") return false;
  if (NUMBER_WORDS.has(text)) return NUMBER_WORDS.get(text);
  const digits = text.replace(/^\$/, "").replace(/[,\s]/g, "");
  if (/^\d+(?:\.\d+)?$/.test(digits)) return Number(digits);
  return undefined;
}

export function resolveSource(sources, ref) {
  const m = ref.match(/^([a-z]+):([^/]+?)(?:\/(\d+(?:\.\d+)?))?$/);
  if (!m) throw new Error(`docs-facts.json has an unreadable value reference: ${ref}`);
  const [, source, path, divisor] = m;
  if (!(source in sources)) throw new Error(`docs-facts.json names unknown source "${source}" in ${ref}`);
  let node = sources[source];
  for (const segment of path.split(".")) {
    if (Array.isArray(node)) node = node.find((item) => item?.id === segment || item?.name === segment);
    else node = node?.[segment];
    if (node === undefined) throw new Error(`${source} has no ${path} (docs-facts.json ${ref})`);
  }
  if (node !== null && typeof node !== "number" && typeof node !== "boolean") {
    throw new Error(`${source} ${path} is no number, boolean or null (docs-facts.json ${ref})`);
  }
  if (divisor && typeof node === "number") return Math.round((node / Number(divisor)) * 100) / 100;
  return node;
}

export function factProblems(fact, page, sources, at) {
  const pattern = new RegExp(fact.match, "m");
  const found = pattern.exec(page.body);
  if (!found) {
    return [`${page.path} no longer says what docs-facts.json fact "${fact.id}" looks for: reword the fact or check the page`];
  }
  const line = page.body.slice(0, found.index).split("\n").length;
  const groups = found.slice(1);
  if (groups.length !== fact.values.length) {
    throw new Error(`docs-facts.json fact "${fact.id}" captures ${groups.length} values but names ${fact.values.length}`);
  }
  const problems = [];
  groups.forEach((raw, index) => {
    const ref = fact.values[index];
    const truth = resolveSource(sources, ref);
    const stated = parseStated(raw ?? "");
    if (stated === undefined) {
      problems.push(`${at(page, line)} states "${raw}" for ${ref}, which this check cannot read as a number`);
    } else if (stated !== truth) {
      problems.push(`${at(page, line)} states ${raw.trim()} for ${fact.id}, the API publishes ${truth === null ? "unlimited" : truth} (${ref})`);
    }
  });
  return problems;
}

export function numberSequence(text) {
  const out = [];
  for (const m of text.matchAll(/(?<![\d.,])\d{1,3}(?:[ \u00a0\u202f.,]\d{3})+(?![\d])|(?<![\d.,])\d+(?![\d])/g)) {
    out.push(Number(m[0].replace(/[^\d]/g, "")));
  }
  return out;
}

export function statesInOrder(units, expected) {
  if (expected.length === 0) return true;
  const found = numberSequence(units.join("\n"));
  for (let i = 0; i + expected.length <= found.length; i++) {
    if (expected.every((value, j) => found[i + j] === value)) return true;
  }
  return false;
}

export function localeFactProblems(fact, page, sources, locale, units) {
  const found = new RegExp(fact.match, "m").exec(page.body);
  if (!found) return [];
  const raws = found.slice(1);
  if (raws.some((raw) => !/^\$?[\d,]+$/.test((raw ?? "").trim()))) return [];
  const expected = fact.values.map((ref) => resolveSource(sources, ref));
  if (expected.some((value) => typeof value !== "number" || !Number.isInteger(value))) return [];
  if (statesInOrder(units, expected)) return [];
  return [`${page.path} [${locale}] does not state ${expected.join(", ")} in that order for ${fact.id}, as the API publishes (${fact.values.join(", ")})`];
}
