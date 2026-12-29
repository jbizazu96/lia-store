/*
|--------------------------------------------------------------------------
| Category Domain Model
|--------------------------------------------------------------------------
|
| Shared category model used throughout LIA.
|
| Every feature that displays product categories should use this
| interface instead of defining its own.
|
*/

import type { Product } from "./product";
import type { StoreKind } from "../config/storeKinds";

/**
 * Product category.
 */
export interface Category {
  /**
   * Unique category ID.
   */
  id: string;

  /**
   * Display name.
   */
  name: string;

  /** Admin-managed optimized category image. */
  iconUrl: string;

  freshnessEligible: boolean;

  /** Kinds of business that may use it. Missing means grocery. */
  storeKinds?: StoreKind[];

  /** Total available products; previews may contain only the first row. */
  productCount?: number;

  /**
   * Products belonging to this category.
   */
  products: Product[];
}
