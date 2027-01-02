import {getProductImageUrl} from "../product/productImageSelector";
import {promotionService} from "../product/promotionService";
import type {Category} from "../types/category";
import {hasBlockedRequiredGroup} from "../types/optionGroup";
import type {Product} from "../types/product";
import type {Store} from "../types/store";

export interface StoreCategory extends Category {
  /* How many products the store has here; `products` is only a sample. */
  productCount: number;
}

/* Checkout refuses a product whose picture is still being prepared. */
export function isPurchasable(product: Product): boolean {
  return product.isAvailable
    && product.stock > 0
    && product.imageStatus === "ready"
    && !hasBlockedRequiredGroup(product.optionGroups ?? []);
}

/* A store may have a category named "All". On pages that already start with an "All" for everything, it isn't shown a second time. */
export const isNamedAll = ({name}: {name: string}): boolean => name.trim().toLowerCase() === "all";

/* What one store sells: each category with a few products, and what is on sale. */
export interface StoreCatalog<S = Store> {
  store: S;
  categories: StoreCategory[];
  onSale: Product[];
}

export interface HomeCategory<S = Store> {
  id: string;
  name: string;
  imageUrl: string;
  stores: {store: S; category: StoreCategory}[];
}

/* The same category from every store as one, the fullest first. */
export function homeCategories<S>(catalogs: Pick<StoreCatalog<S>, "store" | "categories">[]): HomeCategory<S>[] {
  const found = new Map<string, HomeCategory<S>>();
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
  const size = ({stores}: HomeCategory<S>) =>
    stores.reduce((total, {category}) => total + category.productCount, 0);
  for (const entry of found.values()) entry.imageUrl ||= entry.stores[0].category.iconUrl;
  return [...found.values()].sort((first, second) =>
    size(second) - size(first) || first.name.localeCompare(second.name));
}

const SALE_CARD_LENGTH = 3;

export interface StoreSaleCard<S = Store> {
  store: S;
  /* What the store takes off, in a few words. */
  offer: string;
  products: Product[];
}

/* The stores with a sale today, each with a few of its products. */
export function salesNear<S>(catalogs: Pick<StoreCatalog<S>, "store" | "onSale">[]): StoreSaleCard<S>[] {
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
