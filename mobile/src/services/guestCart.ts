import {packGuestCart, unpackGuestCart, type CartContents} from "@shared/cart/guestCart";
import {File, Paths} from "expo-file-system";

/* The cart of someone who hasn't signed in, kept on this phone. */
const file = () => new File(Paths.document, "guest-cart.json");

export function readGuestCart(): CartContents {
  try {
    const saved = file();
    return unpackGuestCart(saved.exists ? saved.textSync() : null);
  } catch (error) {
    console.warn("Unable to read the cart on this phone", error);
    return unpackGuestCart(null);
  }
}

export function saveGuestCart(cart: CartContents): void {
  try {
    const saved = file();
    if (cart.items.length) saved.write(packGuestCart(cart));
    else if (saved.exists) saved.delete();
  } catch (error) {
    console.warn("Unable to keep the cart on this phone", error);
  }
}

/* Only once the account has it, so a failed save can't lose the cart. */
export function forgetGuestCart(): void {
  saveGuestCart({items: [], fulfillmentType: "delivery"});
}
