"use client";

import {useCart} from "@/context/CartContext";
import {promotionService} from "@/services/promotion/promotionService";
import {cartLineId, choicesExtraPrice, type CartItemChoice} from "@/types/optionGroup";
import type {Product} from "@/types/product";
import type {Store} from "@/types/store";

type CartStore = Pick<Store, "id" | "name" | "address" | "phone" | "latitude" | "longitude">;

const toCents = (amount: number) => Math.round(amount * 100) / 100;

/** The "+" and "−" of a store's products. `mayAdd` is asked before anything goes in. */
export function useStoreCart(store: CartStore | null, mayAdd: () => boolean = () => true) {
  const {addItem, updateQuantity, getItemQuantity} = useCart();

  const setQuantity = (productId: string, quantity: number) => {
    if (quantity > getItemQuantity(productId) && !mayAdd()) return;
    updateQuantity(productId, Math.max(0, quantity));
  };

  const add = (product: Product) => {
    if (!store || !mayAdd()) return;
    const quantity = getItemQuantity(product.id);
    if (quantity > 0) {
      updateQuantity(product.id, quantity + 1);
      return;
    }
    void put(product, 1);
  };

  /* Several at once, and a dish with its choices and note: each different one is a line of its own. */
  const put = async (product: Product, quantity: number, choices: CartItemChoice[] = [], note = ""): Promise<boolean> => {
    if (!store) return false;
    const lineId = cartLineId(product.id, choices, note);
    const extra = choicesExtraPrice(choices);
    const price = promotionService.getDiscountedPrice(product.price, product.promotion);
    const {added} = await addItem({
      id: product.id,
      name: product.name,
      price: toCents(price + extra),
      originalPrice: price < product.price ? toCents(product.price + extra) : undefined,
      buyOneGetOne: promotionService.isBuyOneGetOne(product.promotion),
      imageUrl: product.imageUrl,
      storeId: store.id,
      storeName: store.name,
      storeAddress: store.address,
      storePhone: store.phone,
      storeLatitude: store.latitude,
      storeLongitude: store.longitude,
      stock: product.stock,
      size: product.size ?? undefined,
      ...(lineId === product.id ? {} : {lineId}),
      ...(choices.length ? {choices} : {}),
      ...(note ? {specialInstructions: note} : {}),
    }, quantity);
    return added;
  };
  const addSeveral = async (...line: Parameters<typeof put>): Promise<boolean> => mayAdd() && put(...line);

  return {add, addSeveral, setQuantity, quantityOf: getItemQuantity};
}
