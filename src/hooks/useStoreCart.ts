"use client";

import {useCart} from "@/context/CartContext";
import {promotionService} from "@/services/promotion/promotionService";
import type {Product} from "@/types/product";
import type {Store} from "@/types/store";

type CartStore = Pick<Store, "id" | "name" | "address" | "phone" | "latitude" | "longitude">;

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
    const price = promotionService.getDiscountedPrice(product.price, product.promotion);
    void addItem({
      id: product.id,
      name: product.name,
      price,
      originalPrice: price < product.price ? product.price : undefined,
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
    });
  };

  return {add, setQuantity, quantityOf: getItemQuantity};
}
