import {collection, documentId, getDocs, limit, orderBy, query, startAfter, where, type DocumentData} from "firebase/firestore";
import type {Page} from "@/hooks/usePages";
import {db} from "@/lib/firebase";
import {loadCached} from "@/services/cache/clientDataCache";
import {startCustomerPerformanceTrace} from "@/services/performance/customerPerformanceService";
import {isStoreCustomerVisible} from "@/services/store/storeAvailability";
import {storeService} from "@/services/store/storeService";
import type {Product} from "@/types/product";
import type {Store} from "@/types/store";
import {isCustomerVisibleProduct, mapProductDocument} from "../../../shared/product/productMapper";
import {mapStoreDocument} from "../../../shared/store/publicStore";

const PAGE_SIZE = 20;
/* Shorter words aren't in the copies. */
export const SEARCH_FROM = 2;

export interface FoundProduct {
  product: Product;
  store: Store;
}

/* The public copies carry the words they can be found by. `term` comes from `normalizeSearchTerm`. */
function searchPage<Item>(
  name: "storePublicProfiles" | "productPublicProfiles",
  term: string,
  after: string | null,
  read: (documents: {id: string; data: DocumentData}[]) => Item[] | Promise<Item[]>,
): Promise<Page<Item>> {
  if (term.length < SEARCH_FROM) return Promise.resolve({items: [], next: null});
  return loadCached(`search:${name}:${term}:${after ?? ""}`, async () => {
    const {docs, metadata} = await getDocs(query(
      collection(db, name),
      where("searchTokens", "array-contains", term),
      orderBy(documentId()),
      ...(after ? [startAfter(after)] : []),
      /* One more, to know whether another page follows. */
      limit(PAGE_SIZE + 1),
    ));
    /* Without internet Firestore answers with what it remembers, often nothing. */
    if (metadata.fromCache) throw new Error("The search needs the internet.");
    const page = docs.slice(0, PAGE_SIZE);
    return {
      items: await read(page.map((document) => ({id: document.id, data: document.data()}))),
      next: docs.length > PAGE_SIZE ? page[page.length - 1].id : null,
    };
  }, {ttlMs: 30_000, scope: "public"});
}

export const findStores = (term: string, after: string | null) =>
  searchPage("storePublicProfiles", term, after, (documents) =>
    documents.map(({id, data}) => mapStoreDocument(id, data)).filter(isStoreCustomerVisible));

export async function findProducts(term: string, after: string | null): Promise<Page<FoundProduct>> {
  const trace = startCustomerPerformanceTrace("customer_search_ready");
  try {
    const page = await searchPage("productPublicProfiles", term, after, async (documents) => {
      const products = documents.map(({id, data}) => mapProductDocument(id, data))
        .filter((product) => isCustomerVisibleProduct(product) && product.stock > 0);
      /* The copy of the store inside a product knows neither its LIA hours nor its pickup. */
      const ids = [...new Set(products.map(({storeId}) => storeId))];
      const stores = new Map((await Promise.all(ids.map((id) => storeService.getStore(id)))).map((store) => [store?.id, store]));
      return products.flatMap((product) => {
        const store = stores.get(product.storeId);
        return store && isStoreCustomerVisible(store) ? [{product, store}] : [];
      });
    });
    trace.stop({status: "success", result_count: String(page.items.length)});
    return page;
  } catch (error) {
    trace.stop({status: "error"});
    throw error;
  }
}
