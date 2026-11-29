export const PACKAGE_MANAGERS = ["npm", "pnpm", "bun"] as const;
export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

type Variants = Record<PackageManager, string>;

const NPM_COMMAND = /^(?:npm|npx)(?:\s|$)/;
const SEPARATOR = /(\s*(?:&&|\|\||;|\|)\s*)/;

function commandVariants(command: string): Variants | null {
  const at = (pnpm: string, bun: string) => ({ npm: command, pnpm, bun });
  let match = command.match(/^npx\s+(.+)$/);
  if (match) return at(`pnpm dlx ${match[1]}`, `bunx ${match[1]}`);
  match = command.match(/^npm\s+(?:install|i|add)\s+(.+)$/);
  if (match) {
    const args = match[1].replace(/(^|\s)--save-dev(?=\s|$)/, "$1-D");
    return at(`pnpm add ${args}`, `bun add ${args}`);
  }
  if (/^npm\s+(?:install|i)\s*$/.test(command)) return at("pnpm install", "bun install");
  if (/^npm\s+ci\s*$/.test(command))
    return at("pnpm install --frozen-lockfile", "bun install --frozen-lockfile");
  match = command.match(/^npm\s+run\s+(.+)$/);
  if (match) return at(`pnpm ${match[1]}`, `bun run ${match[1]}`);
  match = command.match(/^npm\s+create\s+(.+)$/);
  if (match) return at(`pnpm create ${match[1]}`, `bun create ${match[1]}`);
  return null;
}

type LineResult = { variants: Variants | null; unmapped: boolean };

function lineVariants(line: string): LineResult {
  const prefix = line.match(/^\s*(?:\$\s+)?/)?.[0] ?? "";
  const parts = line.slice(prefix.length).split(SEPARATOR);
  let converted = false;
  let unmapped = false;
  const mapped = parts.map((part, index) => {
    if (index % 2 === 1 || !NPM_COMMAND.test(part)) return null;
    const variants = commandVariants(part);
    if (variants) converted = true;
    else unmapped = true;
    return variants;
  });
  if (!converted) return { variants: null, unmapped };
  const build = (pm: PackageManager) =>
    prefix + parts.map((part, index) => mapped[index]?.[pm] ?? part).join("");
  return { variants: { npm: build("npm"), pnpm: build("pnpm"), bun: build("bun") }, unmapped };
}

/**
 * The same shell commands for npm, pnpm and bun, generated from an npm/npx
 * block. Null when no line is an npm command, when a line already names
 * another package manager (the author picked one on purpose), or when an npm
 * line has no known equivalent.
 */
export function packageManagerVariants(
  code: string,
): Variants | null {
  const lines = code.split("\n");
  if (lines.some((line) => /(?:^|[\s;&|$])(?:pnpm|yarn|bunx?|deno)(?:\s|$)/.test(line))) return null;
  const results = lines.map(lineVariants);
  if (results.some((result) => result.unmapped)) return null;
  if (!results.some((result) => result.variants)) return null;
  const build = (pm: PackageManager) =>
    lines.map((line, index) => results[index].variants?.[pm] ?? line).join("\n");
  return { npm: build("npm"), pnpm: build("pnpm"), bun: build("bun") };
}
