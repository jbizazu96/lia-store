import {File, Paths} from "expo-file-system";
import {unpackSearches} from "@/utils/recentSearches";

/* Only on this phone, never on the server. Signing out removes them. */
const file = () => new File(Paths.document, "recent-searches.json");

export function readRecentSearches(): string[] {
  try {
    const saved = file();
    return unpackSearches(saved.exists ? saved.textSync() : null);
  } catch (error) {
    console.warn("Unable to read the last searches", error);
    return [];
  }
}

export function saveRecentSearches(searches: string[]): void {
  try {
    const saved = file();
    if (searches.length) saved.write(JSON.stringify(searches));
    else if (saved.exists) saved.delete();
  } catch (error) {
    console.warn("Unable to keep the last searches", error);
  }
}
