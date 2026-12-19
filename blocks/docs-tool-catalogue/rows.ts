export interface CatalogueEntry {
  name?: string;
  permission?: string;
  description?: string;
}

export interface CatalogueRow {
  name: string;
  permission: string;
  /** The first sentence: what a person scans for. */
  summary: string;
  /** The rest, written for the agent calling the tool. */
  details: string;
}

const ABBREVIATION = /\b(?:e\.g|i\.e|etc|vs)\.$/i;

/** Splits at the first real sentence end, not at "e.g." or inside a token. */
export function splitDescription(
  description: string,
): Pick<CatalogueRow, "summary" | "details"> {
  for (const match of description.matchAll(/[.!?]\s+/g)) {
    const end = match.index + 1;
    if (ABBREVIATION.test(description.slice(0, end))) continue;
    return {
      summary: description.slice(0, end),
      details: description.slice(end).trim(),
    };
  }
  return { summary: description, details: "" };
}

export function catalogueRows(
  tools: CatalogueEntry[] | undefined,
): CatalogueRow[] {
  return (tools ?? [])
    .filter((tool) => Boolean(tool?.name?.trim()))
    .map((tool) => ({
      name: (tool.name ?? "").trim(),
      permission: tool.permission?.trim() ?? "",
      ...splitDescription(tool.description?.trim() ?? ""),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function filterRows(rows: CatalogueRow[], query: string, permission: string) {
  const term = query.toLowerCase().trim();
  const tokens = term.split(/\s+/).filter(Boolean);
  const matches = rows.filter(row => {
    if (permission && !(permission === "-" ? !row.permission : row.permission.split(/,\s*/).includes(permission))) return false;
    const search = [row.name, row.permission, row.summary, row.details].join(" ").toLowerCase();
    return tokens.every(token => search.includes(token));
  });
  if (!term) return matches;

  function rank(row: CatalogueRow) {
    const name = row.name.toLowerCase();
    if (name === term) return 0;
    if (name.startsWith(term)) return 1;
    if (tokens.every(token => name.includes(token))) return 2;
    return 3;
  }
  return matches.sort((a, b) => rank(a) - rank(b));
}
