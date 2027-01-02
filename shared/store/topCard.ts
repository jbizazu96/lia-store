import {getProductImageUrl} from "../product/productImageSelector";
import type {TopCardDates} from "../types/homePromotion";
import type {Product} from "../types/product";
import {isPurchasable, type StoreCatalog} from "./storeCatalog";

const SHORT_NAME = 24;
const PICKS_LENGTH = 12;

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
export function storePicks<S>(catalogs: Pick<StoreCatalog<S>, "store" | "categories">[], seed: string): {store: S; products: Product[]}[] {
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

/* Stores whose dates keep them off the top card at this moment. */
export function outsideDates(dates: Record<string, TopCardDates>, now: number): string[] {
  return Object.entries(dates)
    .filter(([, {startsAt, endsAt}]) => (startsAt && Date.parse(startsAt) > now) || (endsAt && Date.parse(endsAt) <= now))
    .map(([id]) => id);
}
