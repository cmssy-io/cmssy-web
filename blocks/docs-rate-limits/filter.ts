import { wordFor, type AuthoredLabel, type LimitGroup } from "@/lib/limits";

export function filterLimits(
  groups: LimitGroup[],
  vocabulary: AuthoredLabel[] | undefined,
  query: string,
  scope: string,
) {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!tokens.length && !scope) return groups;
  return groups.map(group => ({
    ...group,
    limits: group.limits.filter(row => {
      if (scope && row.scope !== scope) return false;
      const terms = [row.resource, row.scope, row.window, row.unit]
        .flatMap(key => [key, wordFor(vocabulary, key)]);
      const haystack = [group.label, group.key, row.name, ...terms].join(" ").toLowerCase();
      return tokens.every(token => haystack.includes(token));
    }),
  })).filter(group => group.limits.length);
}
