import {describe, expect, it} from "vitest";
import {joinCarts, packGuestCart, unpackGuestCart, type CartContents} from "../../shared/cart/guestCart";
import type {CartItem} from "../../shared/types/cart";

const HOUR = 60 * 60_000;
const line = (id: string, quantity = 1, storeId = "a"): CartItem =>
  ({id, name: id, price: 2, quantity, storeId, storeName: `Store ${storeId}`});
const cart = (...items: CartItem[]): CartContents => ({items, fulfillmentType: "delivery"});
const EMPTY = cart();

describe("guest cart", () => {
  it("is kept on the device for 48 hours", () => {
    const saved = packGuestCart({items: [line("rice", 2)], fulfillmentType: "pickup"}, 0);
    expect(unpackGuestCart(saved, 47 * HOUR)).toEqual({items: [line("rice", 2)], fulfillmentType: "pickup"});
    expect(unpackGuestCart(saved, 48 * HOUR)).toEqual(EMPTY);
  });

  it("is empty when what was saved can't be used", () => {
    for (const text of [null, "", "{", "null", "[]", "{\"items\":[]}", "{\"items\":{},\"savedAt\":0}"]) {
      expect(unpackGuestCart(text, 0)).toEqual(EMPTY);
    }
    const mixed = [null, {...line("free"), price: "0"}, line("none", 0), line("rice"), line("fish", 1, "b")];
    expect(unpackGuestCart(JSON.stringify({items: mixed, savedAt: 0}), 0).items).toEqual([line("rice")]);
  });

  it("joins the account's cart from the same store, keeping the quantity just chosen", () => {
    expect(joinCarts(cart(line("rice", 1)), cart(line("rice", 5), line("beans")))).toEqual({
      ...cart(line("rice", 1), line("beans")), replacedStore: "",
    });
  });

  it("wins over another store's cart and names that store", () => {
    expect(joinCarts(cart(line("rice")), cart(line("fish", 1, "b"))))
      .toEqual({...cart(line("rice")), replacedStore: "Store b"});
    expect(joinCarts(cart(line("rice")), EMPTY).replacedStore).toBe("");
  });

  it("leaves the account's cart alone when nothing was added", () => {
    expect(joinCarts(EMPTY, cart(line("fish")))).toEqual({...cart(line("fish")), replacedStore: ""});
  });
});
