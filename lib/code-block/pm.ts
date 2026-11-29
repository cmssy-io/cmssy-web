export const PACKAGE_MANAGERS = ["npm", "pnpm", "bun"] as const;
export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

type LineVariants = Record<PackageManager, string> | null;

function lineVariants(line: string): LineVariants {
  const indent = line.match(/^\s*(?:\$\s+)?/)?.[0] ?? "";
  const rest = line.slice(indent.length);
  const at = (npm: string, pnpm: string, bun: string) => ({
    npm: indent + npm,
    pnpm: indent + pnpm,
    bun: indent + bun,
  });

  let match = rest.match(/^npx\s+(.+)$/);
  if (match) return at(rest, `pnpm dlx ${match[1]}`, `bunx ${match[1]}`);
  match = rest.match(/^npm\s+(?:install|i|add)\s+(.+)$/);
  if (match) {
    const args = match[1].replace(/(^|\s)--save-dev(?=\s|$)/, "$1-D");
    return at(rest, `pnpm add ${args}`, `bun add ${args}`);
  }
  if (/^npm\s+(?:install|i)\s*$/.test(rest)) return at(rest, "pnpm install", "bun install");
  if (/^npm\s+ci\s*$/.test(rest))
    return at(rest, "pnpm install --frozen-lockfile", "bun install --frozen-lockfile");
  match = rest.match(/^npm\s+run\s+(.+)$/);
  if (match) return at(rest, `pnpm ${match[1]}`, `bun run ${match[1]}`);
  match = rest.match(/^npm\s+create\s+(.+)$/);
  if (match) return at(rest, `pnpm create ${match[1]}`, `bun create ${match[1]}`);
  return null;
}

/**
 * The same shell commands for npm, pnpm and bun, generated from an npm/npx
 * block. Null when no line is an npm command, when a line already names
 * another package manager (the author picked one on purpose), or when an npm
 * line has no known equivalent.
 */
export function packageManagerVariants(
  code: string,
): Record<PackageManager, string> | null {
  const lines = code.split("\n");
  if (lines.some((line) => /(?:^|[\s;&|$])(?:pnpm|yarn|bunx?|deno)(?:\s|$)/.test(line))) return null;
  const variants = lines.map(lineVariants);
  if (!variants.some(Boolean)) return null;
  if (lines.some((line, index) => !variants[index] && /^\s*(?:\$\s+)?(?:npm|npx)\s/.test(line)))
    return null;
  const build = (pm: PackageManager) =>
    lines.map((line, index) => variants[index]?.[pm] ?? line).join("\n");
  return { npm: build("npm"), pnpm: build("pnpm"), bun: build("bun") };
}
