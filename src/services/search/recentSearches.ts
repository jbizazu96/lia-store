import type {Store} from "@/types/store";
import {unpackSearches, withSearch} from "../../../shared/utils/recentSearches";

/* Only in this browser, never on the server, as in the app. Signing out removes an account's. */
const searchesKey = (uid?: string) => `lia-recent-searches:${uid ?? "guest"}`;
const storesKey = (uid?: string) => `lia-recent-stores:${uid ?? "guest"}`;
const RECENT_STORES = 2;

/* A browser that keeps nothing still searches. */
function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, list: unknown[]): void {
  try {
    if (list.length) window.localStorage.setItem(key, JSON.stringify(list));
    else window.localStorage.removeItem(key);
  } catch {
    /* See above. */
  }
}

export const readRecentSearches = (uid?: string) => unpackSearches(read(searchesKey(uid)));
export const saveRecentSearches = (uid: string | undefined, searches: string[]) => write(searchesKey(uid), searches);
export const keepSearch = (uid: string | undefined, search: string) =>
  saveRecentSearches(uid, withSearch(readRecentSearches(uid), search));

/** A store someone opened from a search. Its rating and hours are asked for again. */
export type RecentStore = Pick<Store, "id" | "name" | "logoUrl">;

export function readRecentStores(uid?: string): RecentStore[] {
  try {
    const stores: unknown = JSON.parse(read(storesKey(uid)) ?? "[]");
    return Array.isArray(stores)
      ? stores.filter((store): store is RecentStore => [store?.id, store?.name, store?.logoUrl].every((value) => typeof value === "string")).slice(0, RECENT_STORES)
      : [];
  } catch {
    return [];
  }
}

export const saveRecentStores = (uid: string | undefined, stores: RecentStore[]) => write(storesKey(uid), stores);
export const keepStore = (uid: string | undefined, {id, name, logoUrl}: RecentStore) =>
  saveRecentStores(uid, [{id, name, logoUrl}, ...readRecentStores(uid).filter((store) => store.id !== id)].slice(0, RECENT_STORES));

export function forgetSearches(uid: string): void {
  saveRecentSearches(uid, []);
  saveRecentStores(uid, []);
}
