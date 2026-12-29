import {promotionService} from "@shared/product/promotionService";
import {getProductImageUrl} from "@shared/product/productImageSelector";
import type {HomePromotion, TopCardDates} from "@shared/types/homePromotion";
import type {Product} from "@shared/types/product";
import type {Store} from "@shared/types/store";
import type {StoreCategory} from "@/services/catalog";
import {isPurchasable} from "@/utils/cart";

const RAIL_LENGTH = 12;
const SHORT_NAME = 24;
const PICKS_LENGTH = 12;

/* What one store sells: each category with a few products, and what is on sale. */
export interface StoreCatalog {
  store: Store;
  categories: StoreCategory[];
  onSale: Product[];
}

export interface HomeCategory {
  id: string;
  name: string;
  imageUrl: string;
  stores: {store: Store; category: StoreCategory}[];
}

/* The same category from every store as one, the fullest first. */
export function homeCategories(catalogs: Pick<StoreCatalog, "store" | "categories">[]): HomeCategory[] {
  const found = new Map<string, HomeCategory>();
  for (const {store, categories} of catalogs) {
    for (const category of categories) {
      const entry = found.get(category.id)
        ?? {id: category.id, name: category.name, imageUrl: "", stores: []};
      const photo = category.products.map((product) => getProductImageUrl(product, "card")).find(Boolean);
      entry.imageUrl ||= photo ?? "";
      entry.stores.push({store, category});
      found.set(category.id, entry);
    }
  }
  const size = ({stores}: HomeCategory) =>
    stores.reduce((total, {category}) => total + category.productCount, 0);
  for (const entry of found.values()) entry.imageUrl ||= entry.stores[0].category.iconUrl;
  return [...found.values()].sort((first, second) =>
    size(second) - size(first) || first.name.localeCompare(second.name));
}

export const storeHighlights = ({categories}: StoreCatalog): Product[] => mixedProducts(categories).slice(0, RAIL_LENGTH);

const SALE_CARD_LENGTH = 3;

export interface StoreSaleCard {
  store: Store;
  /* What the store takes off, in a few words. */
  offer: string;
  products: Product[];
}

/* The stores with a sale today, each with a few of its products. */
export function salesNear(catalogs: Pick<StoreCatalog, "store" | "onSale">[]): StoreSaleCard[] {
  return catalogs.flatMap(({store, onSale}) => {
    const products = onSale.filter((product) => isPurchasable(product) && promotionService.getOffer(product));
    return products.length ? [{store, offer: commonOffer(products), products: products.slice(0, SALE_CARD_LENGTH)}] : [];
  });
}

/* One offer as it is, and different ones as the largest percentage. */
function commonOffer(products: Product[]): string {
  const offers = new Set(products.map((product) => promotionService.getOffer(product)));
  if (offers.size === 1) return [...offers][0];
  const percentages = products.map(({promotion}) => promotion?.type === "discount" ? promotion.discountPercentage ?? 0 : 0);
  return percentages.every((percentage) => percentage > 0) ? `Up to ${Math.max(...percentages)}% Off` : "On sale";
}

/* A mix of the categories' products: the first of each, then the second. */
export function mixedProducts(categories: Pick<StoreCategory, "products">[]): Product[] {
  const lists = categories.map(({products}) => products.filter(isPurchasable));
  const longest = Math.max(0, ...lists.map(({length}) => length));
  return Array.from({length: longest}, (_, index) => lists.flatMap((list) => list[index] ?? []))
    .flat();
}

/* A number that looks random but is always the same for the same text. */
function scatter(text: string): number {
  let hash = 2166136261;
  for (const character of text) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  return (hash ^ (hash >>> 13)) >>> 0;
}

/*
 * Every store's products for the banner, in a random order with each picture
 * once. The same seed gives the same order, so a refresh doesn't change the
 * picture a customer is looking at.
 */
export function storePicks(catalogs: Pick<StoreCatalog, "store" | "categories">[], seed: string): {store: Store; products: Product[]}[] {
  return catalogs.flatMap(({store, categories}) => {
    const byPicture = new Map<string, Product>();
    for (const product of categories.flatMap((category) => category.products)) {
      const picture = getProductImageUrl(product, "details");
      if (picture && isPurchasable(product) && !byPicture.has(picture)) byPicture.set(picture, product);
    }
    /* Long names don't fit well in the banner's large letters, so they come last. */
    const isLong = ({name}: Product) => Number(name.length > SHORT_NAME);
    const products = [...byPicture.values()]
      .sort((first, second) => isLong(first) - isLong(second)
        || scatter(seed + first.id) - scatter(seed + second.id))
      .slice(0, PICKS_LENGTH);
    return products.length ? [{store, products}] : [];
  });
}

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

/* Stores whose dates keep them off the top card at this moment. */
export function outsideDates(dates: Record<string, TopCardDates>, now: number): string[] {
  return Object.entries(dates)
    .filter(([, {startsAt, endsAt}]) => (startsAt && Date.parse(startsAt) > now) || (endsAt && Date.parse(endsAt) <= now))
    .map(([id]) => id);
}
