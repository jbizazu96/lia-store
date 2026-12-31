/*
 * The cart of someone who hasn't signed in. It stays on their own device and
 * moves to their account when they sign in. The server checks every price again.
 */
import {cartLineKey, type CartItem} from "../types/cart";
import type {FulfillmentType} from "../types/fulfillment";

export interface CartContents {
  items: CartItem[];
  fulfillmentType: FulfillmentType;
}

/* The same as a cart saved in an account. */
const KEEP_MS = 48 * 60 * 60_000;
const MAX_LINES = 100;

export function packGuestCart({items, fulfillmentType}: CartContents, now = Date.now()): string {
  return JSON.stringify({items, fulfillmentType, savedAt: now});
}

function isLine(value: unknown): value is CartItem {
  const line = value as CartItem | null;
  return typeof line === "object" && line !== null
    && [line.id, line.name, line.storeId, line.storeName].every((text) => typeof text === "string" && text)
    && Number.isFinite(line.price)
    && Number.isSafeInteger(line.quantity) && line.quantity > 0;
}

/* Empty when nothing was saved, it is too old or it can't be read. */
export function unpackGuestCart(text: string | null, now = Date.now()): CartContents {
  try {
    const saved = JSON.parse(text ?? "") as Partial<CartContents> & {savedAt?: number};
    const age = now - Number(saved.savedAt);
    if (age < KEEP_MS && Array.isArray(saved.items)) {
      return {
        items: saved.items.filter(isLine).filter((line, _index, lines) => line.storeId === lines[0].storeId),
        fulfillmentType: saved.fulfillmentType === "pickup" ? "pickup" : "delivery",
      };
    }
  } catch { /* Nothing saved, or not a cart. */ }
  return {items: [], fulfillmentType: "delivery"};
}

/*
 * What the account's cart becomes at sign-in. A cart holds one store's
 * products, so the one just filled wins over another store's, and
 * `replacedStore` names the store whose items were dropped.
 */
export function joinCarts(guest: CartContents, account: CartContents): CartContents & {replacedStore: string} {
  if (!guest.items.length) return {...account, replacedStore: ""};
  const old = account.items[0];
  if (old?.storeId !== guest.items[0].storeId) return {...guest, replacedStore: old?.storeName ?? ""};
  const added = new Set(guest.items.map(cartLineKey));
  return {
    items: [...guest.items, ...account.items.filter((line) => !added.has(cartLineKey(line)))].slice(0, MAX_LINES),
    fulfillmentType: guest.fulfillmentType,
    replacedStore: "",
  };
}

export function replacedCartNotice(replacedStore: string, storeName: string): string {
  return `We kept the items you just added from ${storeName}. The older items from ${replacedStore} were removed, because an order can only come from one store.`;
}
