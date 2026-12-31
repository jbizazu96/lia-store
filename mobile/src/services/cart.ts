import type {CartItem} from "@shared/types/cart";
import type {FulfillmentType} from "@shared/types/fulfillment";
import {callFunction} from "@/lib/firebase";
import {forgetGuestCart} from "@/services/guestCart";

export interface SavedCart {
  items: CartItem[];
  fulfillmentType: FulfillmentType;
}

const SAVE_DELAY_MS = 500;

let unsaved: SavedCart | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<void> = Promise.resolve();

/* Saves the newest cart shortly after the last change. */
export function saveCartSoon(cart: SavedCart): void {
  unsaved = cart;
  clearTimeout(timer);
  timer = setTimeout(() => void flushCart(), SAVE_DELAY_MS);
}

/* Saves now. One save at a time, so an older cart can't overwrite a newer one. */
export function flushCart(): Promise<void> {
  clearTimeout(timer);
  queue = queue.then(async () => {
    const cart = unsaved;
    if (!cart) return;
    unsaved = null;
    try {
      if (cart.items.length) await callFunction("saveCustomerCart", cart);
      else await callFunction("clearCustomerCart");
      forgetGuestCart();
    } catch (error) {
      console.warn("Unable to save the cart", error);
      /* Tried again on the next change or when the app is left or reopened. */
      unsaved ??= cart;
    }
  });
  return queue;
}

/* After sign-out a cart must never be saved to the next customer's account. */
export function dropUnsavedCart(): void {
  clearTimeout(timer);
  unsaved = null;
}
