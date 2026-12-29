import type {CollectionReference, DocumentSnapshot, Firestore, Query, QueryDocumentSnapshot} from "firebase-admin/firestore";
import {HttpsError} from "firebase-functions/v2/https";
import {normalizeCatalogSearchText} from "../services/catalog/catalogSearchTokens";

/** The administrator sees this many rows at a time, so the server reads no more. */
export const ADMIN_PAGE_SIZE = 15;
/** A filter the database can't answer looks at this many records, then waits for "Keep looking". */
const MAXIMUM_SCAN = 300;
const SCAN_BATCH = 50;
const MAXIMUM_MATCHES = 10;

type Data = Record<string, unknown>;
const record = (value: unknown): Data => value && typeof value === "object" && !Array.isArray(value) ? value as Data : {};
const text = (value: unknown): string => typeof value === "string" ? value.trim() : "";

export async function cursorDocument(collection: CollectionReference, id: unknown): Promise<DocumentSnapshot | null> {
  const cursorId = text(id);
  if (!cursorId) return null;
  if (cursorId.includes("/")) throw new HttpsError("invalid-argument", "The page is invalid.");
  const cursor = await collection.doc(cursorId).get();
  return cursor.exists ? cursor : null;
}

/**
 * The next rows of a sorted query. `accept` drops rows the database can't
 * filter by itself; the page can then be short and still have a next one.
 */
export async function listRows(
  query: Query,
  after: DocumentSnapshot | null,
  accept?: (document: QueryDocumentSnapshot) => boolean,
  size = ADMIN_PAGE_SIZE,
): Promise<{documents: QueryDocumentSnapshot[]; nextCursor: string | null}> {
  const batch = accept ? SCAN_BATCH : size + 1;
  const documents: QueryDocumentSnapshot[] = [];
  let last = after;
  for (let scanned = 0; scanned < MAXIMUM_SCAN; scanned += batch) {
    const page = await (last ? query.startAfter(last) : query).limit(batch).get();
    for (const document of page.docs) {
      if (documents.length === size) return {documents, nextCursor: last?.id ?? null};
      last = document;
      if (!accept || accept(document)) documents.push(document);
    }
    if (page.size < batch) return {documents, nextCursor: null};
  }
  return {documents, nextCursor: last?.id ?? null};
}

/** Names are saved the way people typed them, so try the usual ways to write one. */
export function nameSpellings(value: string): string[] {
  const words = value.trim().replace(/\s+/g, " ");
  const title = words.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, (letter) => letter.toUpperCase());
  return [...new Set([words, title, words.toLowerCase(), words.toUpperCase()])].filter(Boolean);
}

/** Documents whose field starts with one of the values. */
export async function startingWith(query: Query, field: string, values: string[], limit: number): Promise<QueryDocumentSnapshot[]> {
  const pages = await Promise.all(values.map((value) => query
    .where(field, ">=", value).where(field, "<", `${value}\uf8ff`).orderBy(field).limit(limit).get()));
  return [...new Map(pages.flatMap((page) => page.docs).map((document) => [document.id, document])).values()];
}

export async function findStoreIds(db: Firestore, search: string): Promise<string[]> {
  const token = normalizeCatalogSearchText(search).slice(0, 40);
  if (token.length < 2) return [];
  const [open, named] = await Promise.all([
    db.collection("storePublicProfiles").where("searchTokens", "array-contains", token).limit(MAXIMUM_MATCHES).get(),
    /* Stores customers can't see have no public profile. */
    startingWith(db.collection("stores"), "name", nameSpellings(search), MAXIMUM_MATCHES),
  ]);
  return [...new Set([...open.docs, ...named].map(({id}) => id))].slice(0, MAXIMUM_MATCHES);
}

export async function findDriverIds(db: Firestore, search: string): Promise<string[]> {
  const [first, ...rest] = search.trim().split(/\s+/);
  if (!first || search.trim().length < 2) return [];
  const drivers = db.collection("drivers");
  const lastName = rest.join(" ").toLowerCase();
  const [byFirst, byLast] = await Promise.all([
    startingWith(drivers, "firstName", nameSpellings(first), 50),
    lastName ? [] : startingWith(drivers, "lastName", nameSpellings(first), 50),
  ]);
  const found = [...byFirst, ...byLast].filter((driver) => text(driver.get("lastName")).toLowerCase().startsWith(lastName));
  return [...new Set(found.map(({id}) => id))].slice(0, MAXIMUM_MATCHES);
}

export const ORDER_SEARCH_FIELDS = ["order", "customer", "store", "driver"] as const;
export type OrderSearchField = typeof ORDER_SEARCH_FIELDS[number];

export function orderSearch(input: Data): {by: OrderSearchField; words: string} | null {
  const words = text(input.search).replace(/\s+/g, " ").replace(/^#/, "");
  if (!words) return null;
  if (words.length < 2 || words.length > 120) throw new HttpsError("invalid-argument", "Search using 2 to 120 characters.");
  return {by: ORDER_SEARCH_FIELDS.find((field) => field === input.searchBy) ?? "order", words};
}

/** The paid orders a search finds, newest first. Null when nothing can match. */
export async function searchedOrders(db: Firestore, {by, words}: {by: OrderSearchField; words: string}): Promise<{
  query: Query;
  accept?: (order: QueryDocumentSnapshot) => boolean;
} | null> {
  const paid = db.collection("orders").where("checkoutStatus", "==", "confirmed");
  if (by === "store" || by === "driver") {
    const ids = by === "store" ? await findStoreIds(db, words) : await findDriverIds(db, words);
    return ids.length ? {query: paid.where(by === "store" ? "store.id" : "delivery.driverId", "in", ids).orderBy("createdAt", "desc")} : null;
  }
  const token = normalizeCatalogSearchText(words).slice(0, 40);
  if (token.length < 2) return null;
  return {
    /* These words are saved on each order for the store's own search. */
    query: paid.where("storeSearchTokens", "array-contains", token).orderBy("createdAt", "desc"),
    /* They mix numbers, names and emails, and every order number starts with LIA. */
    accept: (order) => {
      const customer = record(order.get("customer"));
      return (by === "order" ? [order.id, order.get("orderNumber")] : [customer.name, customer.email]).some((value) => {
        const saved = normalizeCatalogSearchText(value);
        return saved.startsWith(token) || saved.split(" ").some((word) => word.startsWith(token));
      });
    },
  };
}
