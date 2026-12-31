import {packGuestCart, unpackGuestCart, type CartContents} from "../../../shared/cart/guestCart";

/* The cart of someone who hasn't signed in, kept in this browser. */
const KEY = "lia-guest-cart";

export function readGuestCart(): CartContents {
  try {
    return unpackGuestCart(localStorage.getItem(KEY));
  } catch {
    return unpackGuestCart(null);
  }
}

export function saveGuestCart(cart: CartContents): void {
  try {
    if (cart.items.length) localStorage.setItem(KEY, packGuestCart(cart));
    else localStorage.removeItem(KEY);
  } catch { /* A browser that keeps nothing: the cart lasts until the page closes. */ }
}

/* Only once the account has it, so a failed save can't lose the cart. */
export function forgetGuestCart(): void {
  saveGuestCart({items: [], fulfillmentType: "delivery"});
}
