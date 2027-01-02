import {normalizeSearchTerm} from "@shared/utils/searchTerm";

export const RECENT_SEARCHES = 6;

/* The newest first, each one once, however it was typed. */
export function withSearch(searches: string[], text: string): string[] {
  const search = text.trim().replace(/\s+/g, " ");
  const term = normalizeSearchTerm(search);
  if (term.length < 2) return searches;
  return [search, ...searches.filter((other) => normalizeSearchTerm(other) !== term)].slice(0, RECENT_SEARCHES);
}

export function unpackSearches(saved: string | null): string[] {
  if (!saved) return [];
  try {
    const searches: unknown = JSON.parse(saved);
    return Array.isArray(searches)
      ? searches.filter((search): search is string => typeof search === "string").slice(0, RECENT_SEARCHES)
      : [];
  } catch {
    return [];
  }
}
