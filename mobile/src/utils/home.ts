import {getProductImageUrl} from "@shared/product/productImageSelector";
import type {HomePromotion} from "@shared/types/homePromotion";
import type {Product} from "@shared/types/product";
import type {Store} from "@shared/types/store";
import {storePicks} from "@shared/store/topCard";
import {mixedProducts, type StoreCatalog, type StoreCategory} from "@shared/store/storeCatalog";

export {homeCategories, mixedProducts, salesNear, type HomeCategory, type StoreCatalog, type StoreSaleCard} from "@shared/store/storeCatalog";
export {outsideDates, storePicks} from "@shared/store/topCard";

const RAIL_LENGTH = 12;

export const storeHighlights = ({categories}: StoreCatalog): Product[] => mixedProducts(categories).slice(0, RAIL_LENGTH);

const STORE_PICTURES = 6;

/* A store's own banner, then a few of its products. Always in the same order. */
export function storePictures(store: Store, categories: StoreCategory[]): string[] {
  const banner = store.bannerImageVariants?.large || store.bannerUrl || store.logoUrl;
  const products = storePicks([{store, categories}], store.id)[0]?.products ?? [];
  return [...new Set([banner, ...products.map((product) => getProductImageUrl(product, "details"))])]
    .filter((url): url is string => Boolean(url))
    .slice(0, STORE_PICTURES);
}

/* A row of promotions comes after this many stores' products. */
const STORES_BETWEEN = 2;

/*
 * Where the promotions go on Home: the first row below the nearest stores,
 * the next ones between the stores' products, and what is left before the
 * stores that are farther away.
 */
export function promotionRows(promotions: HomePromotion[], perRow: number, stores: number) {
  const rows = Array.from({length: Math.ceil(promotions.length / perRow)}, (_, row) => promotions.slice(row * perRow, (row + 1) * perRow));
  const between = new Map<number, HomePromotion[]>();
  for (let store = STORES_BETWEEN; store <= stores && between.size + 1 < rows.length; store += STORES_BETWEEN) {
    between.set(store - 1, rows[between.size + 1]);
  }
  return {first: rows[0] ?? [], between, last: rows.slice(between.size + 1)};
}

/* The stores' sales come after this many stores' products, away from the first promotions. */
const STORES_BEFORE_SALES = 3;

/*
 * The store the sales come after, counted from 0, or -1 without stores.
 * Never beside a row of promotions if another place is free.
 */
export function salesPlace(stores: number, {between, last}: Pick<ReturnType<typeof promotionRows>, "between" | "last">): number {
  const lowest = Math.min(STORES_BEFORE_SALES, stores) - 1;
  for (let store = lowest; store >= 0; store -= 1) {
    if (!between.has(store) && !(last.length && store === stores - 1)) return store;
  }
  return lowest;
}

const endOf = ({endsAt}: HomePromotion) => endsAt ? Date.parse(endsAt) : Infinity;

export const notEnded = (promotions: HomePromotion[], now: number) => promotions.filter((promotion) => endOf(promotion) > now);

/* The first of these times that is still to come. Undefined when there is none. */
export function nextMoment(times: (string | null)[], now: number): number | undefined {
  const next = Math.min(...times.map((time) => time ? Date.parse(time) : Infinity).filter((time) => time > now));
  return Number.isFinite(next) ? next : undefined;
}
