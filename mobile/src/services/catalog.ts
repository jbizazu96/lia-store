import type {StoreCategory} from "@shared/store/storeCatalog";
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
  where,
} from "@react-native-firebase/firestore";
import {
  isCustomerVisibleProduct,
  mapProductDocument,
  type ProductDocument,
} from "@shared/product/productMapper";
import {mapStoreDocument} from "@shared/store/publicStore";
import {isStoreCustomerVisible} from "@shared/store/storeAvailability";
import {promotionService} from "@shared/product/promotionService";
import type {Category} from "@shared/types/category";
import type {HomeContent} from "@shared/types/homePromotion";
import type {Product} from "@shared/types/product";
import type {Store} from "@shared/types/store";
import {normalizeSearchTerm} from "@shared/utils/searchTerm";
import type {Page} from "@/hooks/usePages";
import {callFunction, db} from "@/lib/firebase";
import {cached, forget, forgetAll} from "@/services/cache";

/* Prices and stock change, so product answers are kept only briefly. */
const PRODUCT_CACHE_MS = 30_000;
const PICTURE_CACHE_MS = 10 * 60_000;
const PROMOTION_CACHE_MS = 5 * 60_000;
const PAGE_SIZE = 40;
const MENU_PAGE = 100;
const SEARCH_LIMIT = 20;

type RawProduct = ProductDocument & {id: string};

const toProducts = (raw: RawProduct[]): Product[] => raw
  .map((product) => mapProductDocument(product.id, product))
  .filter(isCustomerVisibleProduct);

export type {StoreCategory};

const previewKey = (storeId: string) => `store-preview:${storeId}`;

export const forgetStorePreview = (storeId: string) => forget(previewKey(storeId));

export interface StorePreview {
  /* Each with a few products. */
  categories: StoreCategory[];
  /* A few products that are on sale today. */
  onSale: Product[];
}

export function getStorePreview(storeId: string): Promise<StorePreview> {
  return cached(previewKey(storeId), PRODUCT_CACHE_MS, async () => {
    const {categories, onSale} = await callFunction<{
      categories: (Omit<StoreCategory, "products"> & {products: RawProduct[]})[];
      onSale?: RawProduct[];
    }>("getCustomerStoreProductPreview", {storeId});
    return {
      categories: categories
        .map((category) => ({...category, products: toProducts(category.products)}))
        .filter((category) => category.productCount > 0),
      onSale: toProducts(onSale ?? []),
    };
  });
}

/* The same, kept longer, for pages that only need pictures. */
export function getStorePictureCatalog(storeId: string): Promise<StoreCategory[]> {
  return cached(`store-pictures:${storeId}`, PICTURE_CACHE_MS, async () => (await getStorePreview(storeId)).categories);
}

export interface ProductCursor {
  name: string;
  id: string;
}

export async function getProductPage(
  storeId: string,
  options: {categoryId?: string; searchTerm?: string; onSale?: boolean; cursor?: ProductCursor | null; pageSize?: number},
): Promise<Page<Product, ProductCursor>> {
  const result = await callFunction<{
    products: RawProduct[];
    hasMore: boolean;
    nextCursor: ProductCursor | null;
  }>("getCustomerStoreProducts", {
    storeId,
    cursor: options.cursor ?? null,
    pageSize: options.pageSize ?? PAGE_SIZE,
    ...(options.categoryId ? {categoryValues: [options.categoryId]} : {}),
    ...(options.searchTerm ? {searchTerm: options.searchTerm} : {}),
    ...(options.onSale ? {onSale: true} : {}),
  });
  const products = toProducts(result.products);
  return {
    items: options.onSale ? products.filter((product) => promotionService.getOffer(product)) : products,
    next: result.hasMore ? result.nextCursor : null,
  };
}

const menuKey = (storeId: string) => `menu:${storeId}`;

export const forgetMenu = (storeId: string) => forget(menuKey(storeId));

/* Every dish of a restaurant. */
export function getMenu(storeId: string): Promise<Product[]> {
  return cached(menuKey(storeId), PRODUCT_CACHE_MS, async () => {
    const dishes: Product[] = [];
    let cursor: ProductCursor | null = null;
    do {
      const page: Page<Product, ProductCursor> = await getProductPage(storeId, {cursor, pageSize: MENU_PAGE});
      dishes.push(...page.items);
      cursor = page.next;
    } while (cursor);
    return dishes;
  });
}

/* The full product, including restaurant options. Null if it was removed. */
export async function getProduct(productId: string): Promise<Product | null> {
  const snapshot = await getDoc(doc(db, "productPublicProfiles", productId));
  const data = snapshot.data();
  return data ? mapProductDocument(snapshot.id, data) : null;
}

/* The admin's choices for Home. A first-order promotion depends on the customer. */
export function getHomeContent(uid = ""): Promise<HomeContent> {
  return cached(`home-content:${uid}`, PROMOTION_CACHE_MS, () => callFunction<HomeContent>("getCustomerHomePromotions"));
}

export function forgetHomeContent(): void {
  forgetAll("home-content:");
}

/* Calls back each time the admin changes Home, not for what was already there. */
export function listenToHomeChanges(onChange: () => void): () => void {
  let known: number | undefined;
  return onSnapshot(doc(db, "publicSignals", "home"), (snapshot) => {
    const changedAt = (snapshot.data()?.changedAt as {toMillis: () => number} | null | undefined)?.toMillis() ?? 0;
    if (known !== undefined && changedAt !== known) onChange();
    known = changedAt;
  }, (error) => console.warn("Unable to follow changes to Home", error));
}

export interface FoundProduct {
  product: Product;
  storeName: string;
}

/* One page of a search through all stores. `next` is the last one's id. */
function searchPage<Item>(
  name: "storePublicProfiles" | "productPublicProfiles",
  text: string,
  after: string | null,
  read: (id: string, data: ProductDocument) => Item[],
): Promise<Page<Item, string>> {
  const term = normalizeSearchTerm(text);
  if (term.length < 2) return Promise.resolve({items: [], next: null});
  return cached(`search:${name}:${term}:${after ?? ""}`, PRODUCT_CACHE_MS, async () => {
    const {docs, metadata} = await getDocs(query(
      collection(db, name),
      where("searchTokens", "array-contains", term),
      orderBy(documentId()),
      ...(after ? [startAfter(after)] : []),
      /* One more, to know whether another page follows. */
      limit(SEARCH_LIMIT + 1),
    ));
    /* Without internet Firestore answers with what it remembers, often nothing. */
    if (metadata.fromCache) throw new Error("The search needs the internet.");
    const page = docs.slice(0, SEARCH_LIMIT);
    return {
      items: page.flatMap((document) => read(document.id, document.data())),
      next: docs.length > SEARCH_LIMIT ? page[page.length - 1].id : null,
    };
  });
}

export const findStores = (text: string, after: string | null) =>
  searchPage("storePublicProfiles", text, after, (id, data) => [mapStoreDocument(id, data)].filter(isStoreCustomerVisible));

export const findProducts = (text: string, after: string | null) =>
  searchPage<FoundProduct>("productPublicProfiles", text, after, (id, data) => {
    /* The product carries a copy of its store, so no second read. */
    if (!data.storeSummary || !isStoreCustomerVisible(data.storeSummary)) return [];
    const product = mapProductDocument(id, data);
    if (!isCustomerVisibleProduct(product) || product.stock <= 0) return [];
    return [{product, storeName: String(data.storeSummary.name ?? "")}];
  });
