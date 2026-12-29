import type {OrderQuote} from "@shared/delivery/orderQuote";
import {lineTotalCents, usualLineTotalCents} from "@shared/product/lineTotal";
import {promotionService} from "@shared/product/promotionService";
import {getProductImageUrl} from "@shared/product/productImageSelector";
import {cartLineKey, type CartItem} from "@shared/types/cart";
import type {FulfillmentType} from "@shared/types/fulfillment";
import {
  cartLineId,
  choicesExtraPrice,
  hasBlockedRequiredGroup,
  type CartItemChoice,
} from "@shared/types/optionGroup";
import type {Product} from "@shared/types/product";
import type {Store} from "@shared/types/store";

/* The server's limits. */
const MAX_LINES = 100;
const MAX_QUANTITY = 99;

export type NewCartLine = Omit<CartItem, "quantity">;

export const toCents = (dollars: number) => Math.round(dollars * 100);

/* Checkout refuses a product whose picture is still being prepared. */
export function isPurchasable(product: Product): boolean {
  return product.isAvailable
    && product.stock > 0
    && product.imageStatus === "ready"
    && !hasBlockedRequiredGroup(product.optionGroups ?? []);
}

export function maxQuantity({stock}: Pick<CartItem, "stock">): number {
  return Math.min(stock ?? MAX_QUANTITY, MAX_QUANTITY);
}

export function cartLine(product: Product, store: Store, choices: CartItemChoice[], note: string): NewCartLine {
  const extra = choicesExtraPrice(choices);
  const price = promotionService.getDiscountedPrice(product.price, product.promotion);
  const imageUrl = getProductImageUrl(product, "card");
  const instructions = note.trim();
  const lineId = cartLineId(product.id, choices, instructions);
  return {
    id: product.id,
    name: product.name,
    price: (toCents(price) + toCents(extra)) / 100,
    ...(price < product.price ? {originalPrice: (toCents(product.price) + toCents(extra)) / 100} : {}),
    ...(promotionService.isBuyOneGetOne(product.promotion) ? {buyOneGetOne: true} : {}),
    ...(imageUrl ? {imageUrl} : {}),
    stock: product.stock,
    storeId: store.id,
    storeName: store.name,
    storeAddress: store.formattedAddress || store.address,
    storePhone: store.phone,
    storeLatitude: store.latitude,
    storeLongitude: store.longitude,
    ...(product.size?.value && product.size.unit ? {size: product.size} : {}),
    ...(lineId === product.id ? {} : {lineId}),
    ...(choices.length ? {choices} : {}),
    ...(instructions ? {specialInstructions: instructions} : {}),
  };
}

/* A cart holds one store's products, so another store's line replaces them. */
export function addLine(items: CartItem[], line: NewCartLine, quantity: number): CartItem[] {
  const kept = items[0]?.storeId === line.storeId ? items : [];
  const key = cartLineKey(line);
  const existing = kept.find((item) => cartLineKey(item) === key);
  const next = {...line, quantity: Math.min((existing?.quantity ?? 0) + quantity, maxQuantity(line))};
  if (existing) return kept.map((item) => item === existing ? next : item);
  return kept.length < MAX_LINES ? [...kept, next] : kept;
}

export function setLineQuantity(items: CartItem[], key: string, quantity: number): CartItem[] {
  return items.flatMap((item) => {
    if (cartLineKey(item) !== key) return [item];
    return quantity > 0 ? [{...item, quantity: Math.min(quantity, maxQuantity(item))}] : [];
  });
}

export function subtotalCents(items: CartItem[]): number {
  return items.reduce((total, item) => total + lineTotalCents(item), 0);
}

/* What sales take off this cart. */
export function savingsCents(items: CartItem[]): number {
  return items.reduce((total, item) => total + usualLineTotalCents(item) - lineTotalCents(item), 0);
}

/* Before tax and tip. Without an address, the delivery fee isn't known yet. */
export function cartTotalCents(
  type: FulfillmentType,
  subtotal: number,
  quote: Pick<OrderQuote, "deliveryFeeCents" | "serviceFeeCents">,
  distanceMiles: number | null,
): number {
  return subtotal + quote.serviceFeeCents + (type === "delivery" && distanceMiles !== null ? quote.deliveryFeeCents : 0);
}

export function itemCount(items: Pick<CartItem, "quantity">[]): number {
  return items.reduce((total, item) => total + item.quantity, 0);
}

/* The line's choices as the restaurant offers them today; null if they no longer work. */
function currentChoices(item: CartItem, product: Product): CartItemChoice[] | null {
  const groups = product.storeKind === "restaurant" ? product.optionGroups ?? [] : [];
  const picked = item.choices ?? [];
  const current = groups.flatMap((group) => group.choices
    .filter((choice) => choice.available
      && picked.some((old) => old.groupId === group.id && old.choiceId === choice.id))
    .map((choice) => ({
      groupId: group.id,
      choiceId: choice.id,
      groupName: group.name,
      name: choice.name,
      price: choice.price,
    })));
  const fits = groups.every(({id, minSelections, maxSelections}) => {
    const count = current.filter((choice) => choice.groupId === id).length;
    return count >= minSelections && count <= maxSelections;
  });
  return fits && current.length === picked.length ? current : null;
}

/*
 * Brings a saved cart up to date with today's prices and stock, and says
 * what changed. `products` holds null for a product that was removed.
 */
export function refreshCart(
  items: CartItem[],
  products: Map<string, Product | null>,
): {items: CartItem[]; changes: string[]} {
  const changes: string[] = [];
  const next = items.flatMap((item) => {
    const product = products.get(item.id);
    /* Added while the products were loading, so it is already current. */
    if (product === undefined) return [item];
    const choices = product && product.storeId === item.storeId && isPurchasable(product)
      ? currentChoices(item, product)
      : null;
    if (!product || !choices) {
      changes.push(`${item.name} is no longer available and was removed.`);
      return [];
    }
    const price = promotionService.getDiscountedPrice(product.price, product.promotion);
    const extra = toCents(choicesExtraPrice(choices));
    const {originalPrice: _old, buyOneGetOne: wasBuyOneGetOne, size: _size, choices: _choices, ...rest} = item;
    const updated: CartItem = {
      ...rest,
      name: product.name,
      price: (toCents(price) + extra) / 100,
      ...(price < product.price ? {originalPrice: (toCents(product.price) + extra) / 100} : {}),
      ...(promotionService.isBuyOneGetOne(product.promotion) ? {buyOneGetOne: true} : {}),
      stock: product.stock,
      ...(product.size?.value && product.size.unit ? {size: product.size} : {}),
      ...(choices.length ? {choices} : {}),
      quantity: Math.min(item.quantity, maxQuantity(product)),
    };
    if (toCents(updated.price) !== toCents(item.price)) changes.push(`The price of ${item.name} changed.`);
    if (wasBuyOneGetOne && !updated.buyOneGetOne) changes.push(`"Buy 1, get 1 free" ended for ${item.name}.`);
    if (updated.quantity !== item.quantity) changes.push(`Only ${updated.quantity} of ${item.name} left.`);
    return [updated];
  });
  return {items: next, changes};
}
