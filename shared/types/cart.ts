/*
|--------------------------------------------------------------------------
| Cart Types
|--------------------------------------------------------------------------
|
| Shared, display-only cart data. Checkout never trusts these fields for
| pricing, inventory, or store eligibility; Firebase Functions rebuild all
| payment-critical values from Firestore.
|
*/

import type {CartItemChoice} from "./optionGroup";

export interface CartItem {
  id: string;

  name: string;

  price: number;

  originalPrice?: number;

  /* On sale as "Buy 1, get 1 free": see product/lineTotal.ts. */
  buyOneGetOne?: boolean;

  imageUrl?: string;

  quantity: number;

  /* Stock snapshot used only to prevent an avoidable cart over-selection. */
  stock?: number;

  storeId: string;

  storeName: string;

  storeAddress?: string;

  storePhone?: string;

  storeLatitude?: number;

  storeLongitude?: number;

  size?: {
    value: number;
    unit: string;
  };
  /*
   * Restaurant lines: the line key, picked choices, and note. Items
   * without choices have no lineId and are keyed by product ID as before.
   * price already includes the choices; checkout recomputes it.
   */
  lineId?: string;
  choices?: CartItemChoice[];
  specialInstructions?: string;
}

/* The key a cart line is stored under. */
export function cartLineKey(item: Pick<CartItem, "id" | "lineId">): string {
  return item.lineId || item.id;
}
