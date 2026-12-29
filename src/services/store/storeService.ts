/*
|--------------------------------------------------------------------------
| Store Service
|--------------------------------------------------------------------------
|
| Responsible for retrieving public Store domain models from Firestore.
|
| Pages and components should not access the private stores collection
| directly. Customer discovery reads a server-managed public profile.
|
*/

/**
 * Convert Firestore store data into the shared Store domain model.
 *
 * Both getStore() and getStores() use this function so store mapping
 * remains consistent throughout the application.
 */

import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  startAfter,
} from "firebase/firestore";
import {mapStoreDocument} from "../../../shared/store/publicStore";

import { db } from "@/lib/firebase";
import {
  loadCached,
} from "@/services/cache/clientDataCache";
import type { Store } from "@/types/store";

export interface StoreCatalogCursor { name: string; id: string }
export interface StoreCatalogPage {
  stores: Store[];
  hasMore: boolean;
  nextCursor: StoreCatalogCursor | null;
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export const storeService = {
  async getStoresPage(
    cursor: StoreCatalogCursor | null = null,
    pageSize = 40,
  ): Promise<StoreCatalogPage> {
    const requestedSize = Math.min(100, Math.max(1, Math.floor(pageSize)));
    const loadPage = async (): Promise<StoreCatalogPage> => {
      const constraints = [
        orderBy("name", "asc"),
        orderBy(documentId(), "asc"),
        ...(cursor ? [startAfter(cursor.name, cursor.id)] : []),
        limit(requestedSize + 1),
      ];
      const snapshot = await getDocs(query(
        collection(db, "storePublicProfiles"),
        ...constraints,
      ));
      const pageDocuments = snapshot.docs.slice(0, requestedSize);
      const lastDocument = pageDocuments.at(-1);

      return {
        stores: pageDocuments.map((storeDocument) =>
          mapStoreDocument(storeDocument.id, storeDocument.data())
        ),
        hasMore: snapshot.docs.length > requestedSize,
        nextCursor: lastDocument
          ? {name: text(lastDocument.data().name), id: lastDocument.id}
          : null,
      };
    };

    /*
     * The sanitized projection is publicly readable by design. Reading it
     * directly removes a Cloud Functions cold start from customer Home.
     * Cache only the first page, which is the critical visible catalog.
     */
    return cursor
      ? loadPage()
      : loadCached(
        `customer-store-catalog:first:${requestedSize}`,
        loadPage,
        {ttlMs: 30_000, scope: "public"},
      );
  },

  /**
   * Get all customer-visible stores from the server-managed public
   * projection. No private stores/{storeId} data is available to the browser.
   */
  async getStores(): Promise<Store[]> {
    return loadCached(
      "customer-store-catalog",
      async () => {
        const stores: Store[] = [];
        let cursor: StoreCatalogCursor | null = null;
        do {
          const page: StoreCatalogPage = await storeService.getStoresPage(cursor, 100);
          stores.push(...page.stores);
          cursor = page.hasMore ? page.nextCursor : null;
        } while (cursor);
        return stores;
      },
      { ttlMs: 15_000, scope: "public" },
    );
  },

  /**
   * Subscribe to store changes so customer discovery updates as soon as an
   * administrator activates a newly approved store.
   */
  listenToStores(
    onChange: (stores: Store[]) => void,
    onError?: (error: Error) => void
  ): () => void {
    /*
     * The public projection contains only approved, active stores and carries
     * no owner, Stripe, business-registration, or document-review data.
     * This is appropriate for a direct real-time customer listener.
     */
    return onSnapshot(
      collection(db, "storePublicProfiles"),
      (snapshot) => {
        onChange(
          snapshot.docs.map((storeDocument) =>
            mapStoreDocument(
              storeDocument.id,
              storeDocument.data()
            )
          )
        );
      },
      (error) => onError?.(error)
    );
  },

  /**
   * Get one store by ID.
   */
  async getStore(
    storeId: string
  ): Promise<Store | null> {
    if (!storeId.trim()) return null;

    return loadCached(
      `customer-store:${storeId}`,
      async () => {
        const snapshot = await getDoc(
          doc(db, "storePublicProfiles", storeId)
        );

        if (!snapshot.exists()) return null;

        return mapStoreDocument(
          snapshot.id,
          snapshot.data()
        );
      },
      { ttlMs: 30_000, scope: "public" },
    );
  },

  /**
   * Subscribe to a single customer-visible store so name, opening status,
   * banner, and marketplace availability update without a page reload.
   */
  listenToStore(
    storeId: string,
    onChange: (store: Store | null) => void,
    onError?: (error: Error) => void
  ): () => void {
    if (!storeId.trim()) {
      onChange(null);
      return () => undefined;
    }

    return onSnapshot(
      doc(db, "storePublicProfiles", storeId),
      (snapshot) => {
        onChange(
          snapshot.exists()
            ? mapStoreDocument(snapshot.id, snapshot.data())
            : null
        );
      },
      (error) => onError?.(error)
    );
  },
};
