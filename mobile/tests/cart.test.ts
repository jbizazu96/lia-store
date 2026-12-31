import {beforeEach, describe, expect, it, vi} from "vitest";
import type {CartItem} from "@shared/types/cart";
import type {Product} from "@shared/types/product";
import type {Store} from "@shared/types/store";

const {callFunction, forgetGuestCart} = vi.hoisted(() => ({callFunction: vi.fn(), forgetGuestCart: vi.fn()}));
vi.mock("@/services/guestCart", () => ({forgetGuestCart}));
vi.mock("@/lib/firebase", () => ({callFunction, db: {}}));
vi.mock("@react-native-firebase/firestore", () => ({doc: vi.fn(), onSnapshot: vi.fn()}));

import {dropUnsavedCart, flushCart, saveCartSoon} from "@/services/cart";
import {estimateTax, preparePayment} from "@/services/checkout";
import {
  addLine, cartLine, cartTotalCents, isPurchasable, itemCount, refreshCart, savingsCents, setLineQuantity, subtotalCents,
} from "@/utils/cart";
import {parseTip} from "@/utils/tip";

const store = {id: "s", name: "Store"} as Store;
const rice = {
  id: "rice", storeId: "s", name: "Rice", price: 10.1, stock: 5, isAvailable: true, imageStatus: "ready",
} as Product;
const beef = {groupId: "g", choiceId: "beef", groupName: "Protein", name: "Beef", price: 2.35};
const dish = {
  ...rice, id: "dish", name: "Dish", stock: 9999, storeKind: "restaurant",
  optionGroups: [{
    id: "g", name: "Protein", minSelections: 1, maxSelections: 1,
    choices: [
      {id: "beef", name: "Beef", price: 2.35, available: true},
      {id: "fish", name: "Fish", price: 0, available: true},
    ],
  }],
} as Product;
const line = (product: Product, quantity: number, choices = [] as typeof beef[], note = ""): CartItem =>
  ({...cartLine(product, store, choices, note), quantity});

describe("cart", () => {
  it("adds up savings and the total before tax", () => {
    expect(savingsCents([{...line(rice, 3), price: 8, originalPrice: 10.1}, line(rice, 2)])).toBe(630);
    const quote = {deliveryFeeCents: 1007, serviceFeeCents: 307};
    expect(cartTotalCents("delivery", 6147, quote, 5.3)).toBe(7461);
    expect(cartTotalCents("delivery", 6147, quote, null)).toBe(6454);
    expect(cartTotalCents("pickup", 6147, {deliveryFeeCents: 0, serviceFeeCents: 184}, 5.3)).toBe(6331);
  });

  it("gives every second one free, but not a dish's extras", () => {
    const bogo = {type: "bogo"} as Product["promotion"];
    const total = (product: Product, quantity: number, choices = [] as typeof beef[]) =>
      subtotalCents([line({...product, promotion: bogo}, quantity, choices)]);
    expect([1, 2, 3, 4].map((quantity) => total(rice, quantity))).toEqual([1010, 1010, 2020, 2020]);
    expect(total(dish, 2, [beef])).toBe(1010 + 2 * 235);
    expect(savingsCents([line({...rice, promotion: bogo}, 3)])).toBe(1010);
  });

  it("says when a sale that was in the cart ended", () => {
    const saved = [line({...rice, promotion: {type: "bogo"} as Product["promotion"]}, 2)];
    const {items, changes} = refreshCart(saved, new Map([["rice", rice]]));
    expect(items[0].buyOneGetOne).toBeUndefined();
    expect(subtotalCents(items)).toBe(2020);
    expect(changes).toEqual(['"Buy 1, get 1 free" ended for Rice.']);
  });

  it("adds the same line together and stops at the stock", () => {
    const items = addLine(addLine([], cartLine(rice, store, [], ""), 3), cartLine(rice, store, [], ""), 3);
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(5);
    expect(subtotalCents(items)).toBe(5050);
  });

  it("keeps different choices and notes apart, and prices the choices", () => {
    const items = [line(dish, 1, [beef]), line(dish, 2, [{...beef, choiceId: "fish", price: 0}], "no salt")];
    expect(new Set(items.map(({lineId}) => lineId)).size).toBe(2);
    expect(items[0].lineId).toMatch(/^[A-Za-z0-9_-]{1,120}$/);
    expect(items[0].price).toBe(12.45);
    expect(itemCount(items)).toBe(3);
  });

  it("holds one store's products", () => {
    const other = cartLine({...rice, id: "tea"}, {...store, id: "other"}, [], "");
    expect(addLine([line(rice, 1)], other, 1).map(({id}) => id)).toEqual(["tea"]);
  });

  it("removes a line at zero", () => {
    expect(setLineQuantity([line(rice, 2)], "rice", 0)).toEqual([]);
    expect(setLineQuantity([line(rice, 2)], "rice", 50)[0].quantity).toBe(5);
  });

  it("refuses products the server would refuse", () => {
    expect(isPurchasable(rice)).toBe(true);
    expect(isPurchasable({...rice, imageStatus: "processing"})).toBe(false);
    expect(isPurchasable({...rice, stock: 0})).toBe(false);
  });
});

describe("refreshing a cart", () => {
  it("leaves an unchanged cart alone", () => {
    const items = [line(rice, 2), line(dish, 1, [beef], "hot")];
    const result = refreshCart(items, new Map([["rice", rice], ["dish", dish]]));
    expect(result.changes).toEqual([]);
    expect(result.items).toEqual(items);
  });

  it("updates prices and quantities and says so", () => {
    const {items, changes} = refreshCart([line(rice, 4)], new Map([["rice", {...rice, price: 11, stock: 2}]]));
    expect(items[0]).toMatchObject({price: 11, quantity: 2, stock: 2});
    expect(changes).toHaveLength(2);
  });

  it("removes products and choices that are gone", () => {
    const noBeef = {...dish, optionGroups: [{...dish.optionGroups![0], choices: dish.optionGroups![0].choices.slice(1)}]};
    const {items, changes} = refreshCart(
      [line(rice, 1), line(dish, 1, [beef])],
      new Map<string, Product | null>([["rice", null], ["dish", noBeef]]),
    );
    expect(items).toEqual([]);
    expect(changes).toHaveLength(2);
  });
});

describe("saving a cart", () => {
  beforeEach(() => {
    dropUnsavedCart();
    callFunction.mockReset().mockResolvedValue({});
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  const cart = (quantity: number) => ({items: [line(rice, quantity)], fulfillmentType: "delivery" as const});

  it("sends only the newest cart", async () => {
    saveCartSoon(cart(1));
    saveCartSoon(cart(2));
    await flushCart();
    await flushCart();
    expect(callFunction.mock.calls).toEqual([["saveCustomerCart", cart(2)]]);
  });

  it("clears an empty cart", async () => {
    saveCartSoon({items: [], fulfillmentType: "pickup"});
    await flushCart();
    expect(callFunction.mock.calls).toEqual([["clearCustomerCart"]]);
  });

  it("tries again after a failure, but not after sign-out", async () => {
    callFunction.mockRejectedValueOnce(new Error("offline"));
    saveCartSoon(cart(1));
    forgetGuestCart.mockClear();
    await flushCart();
    /* The phone keeps a guest's cart until the account has it. */
    expect(forgetGuestCart).not.toHaveBeenCalled();
    await flushCart();
    expect(forgetGuestCart).toHaveBeenCalledOnce();
    expect(callFunction).toHaveBeenCalledTimes(2);
    saveCartSoon(cart(3));
    dropUnsavedCart();
    await flushCart();
    expect(callFunction).toHaveBeenCalledTimes(2);
  });
});

describe("sending an order", () => {
  beforeEach(() => callFunction.mockReset().mockResolvedValue({taxAmount: 70}));
  const order = {
    type: "pickup" as const, items: [line(dish, 1, [beef], "hot")], address: null, window: null,
    contactName: " Ana ", contactPhone: "(319) 555 - 0100", instructions: " Side door ", tipCents: 300,
  };

  it("sends choices but never prices, and no tip for pickup", async () => {
    await preparePayment(order);
    const [name, input] = callFunction.mock.calls[0];
    expect(name).toBe("prepareCheckoutPayment");
    expect(input).toMatchObject({
      paymentClient: "mobile", fulfillmentType: "pickup", fulfillmentTiming: "asap", storeId: "s",
      contactName: "Ana", pickupInstructions: "Side door", tipAmountCents: 0,
      items: [{productId: "dish", choices: [{groupId: "g", choiceId: "beef"}], specialInstructions: "hot"}],
    });
    expect(input).not.toHaveProperty("deliveryAddress");
    expect(JSON.stringify(input)).not.toContain("price");
  });

  it("estimates tax with the fees shown", async () => {
    expect(await estimateTax({...order, deliveryFeeCents: 0, serviceFeeCents: 199})).toBe(70);
    expect(callFunction.mock.calls[0][1]).toMatchObject({deliveryFeeAmount: 0, serviceFeeAmount: 199});
  });
});

describe("typed tips", () => {
  it.each([["", 0], ["5", 500], ["$5.25", 525], [".5", 50], ["500", 50000], ["501", null], ["abc", null], ["1.234", null]])(
    "%s", (text, cents) => expect(parseTip(text)).toBe(cents));
});
