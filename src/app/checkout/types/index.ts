/*
|--------------------------------------------------------------------------
| Checkout View Models
|--------------------------------------------------------------------------
|
| These types describe data used temporarily by the Checkout UI.
|
| They are NOT:
|
| • Firestore documents
| • Order domain models
| • Shipday models
| • Stripe models
|
| The checkout page sends this data to the order mapper, which creates
| the shared Order domain model from src/types/order.ts.
|
*/

import type {CartItemChoice} from "@/types/optionGroup";

/**
 * Customer delivery address entered or selected during checkout.
 */
export interface CheckoutAddress {
  street: string;

  city: string;

  state: string;

  zip: string;

  latitude?: number;

  longitude?: number;

  formattedAddress?: string;
}

/**
 * Product displayed in the checkout order summary.
 */
export interface CheckoutItem {
  id: string;

  storeId: string;

  storeName: string;

  name: string;

  price: number;

  /** Regular unit price before an active product discount. */
  originalPrice?: number;

  buyOneGetOne?: boolean;

  quantity: number;

  imageUrl?: string;

  size?: {
    value: number;
    unit: string;
  } | null;

  /* Restaurant lines: line key, picked choices, and note. */
  lineId?: string;

  choices?: CartItemChoice[];

  specialInstructions?: string;
}

export interface CheckoutTotals {
  /*
    Merchandise total before delivery, platform fees, tax, and tip.
  */
  subtotal: number;

  /*
    Distance-based delivery charge.

    This can become zero when the order qualifies for free delivery.
  */
  deliveryFee: number;

  /* Delivery price before a free-delivery promotion is applied. */
  originalDeliveryFee: number;

  /*
    Customer-facing platform fee retained by LIA.

    The current MVP default is:

    - 5% of the merchandise subtotal
    - Minimum $1.99
    - Maximum $9.99

    These defaults will later be replaced by pricing settings managed
    through the admin panel.
  */
  serviceFee: number;

  /*
    Current estimated sales tax.
  */
  tax: number;

  /*
    Customer-selected driver tip.
  */
  tip: number;

  /*
    Final customer-facing total.

    subtotal
    + deliveryFee
    + serviceFee
    + tax
    + tip
  */
  total: number;
}
