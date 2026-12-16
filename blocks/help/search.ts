import { searchTerms } from "@/lib/docs-search-rank";

export function words(text: string) {
  return searchTerms(text.replace(/[^\p{L}\p{M}\p{N}]+/gu, " "));
}

export function matchesHelp(text: string, terms: string[]) {
  const tokens = words(text);
  return terms.every(term => tokens.some(token => token.startsWith(term)));
}
