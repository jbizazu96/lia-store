/*
|--------------------------------------------------------------------------
| Promotion Service
|--------------------------------------------------------------------------
|
| Responsible for working with Promotion domain models.
|
| This service centralizes promotion logic so pages and components never
| implement discount rules themselves.
|
| Future responsibilities:
|
| • Store promotions
| • Product promotions
| • Coupon codes
| • Holiday campaigns
| • Flash sales
| • Scheduled promotions
| • Automatic expiration
|
*/

import type {
  Promotion,
} from "../types/promotion";

/*
|--------------------------------------------------------------------------
| Promotion Service
|--------------------------------------------------------------------------
*/

export const promotionService = {
  /*
  |--------------------------------------------------------------------------
  | Is Promotion Active
  |--------------------------------------------------------------------------
  */

    isActive(
      promotion: Promotion | null | undefined,
      now: Date = new Date()
    ): boolean {
      if (!promotion) {
        return false;
      }

      /*
      * Legacy promotions may not have isActive.
      * Undefined is treated as enabled.
      */

      if (promotion.isActive === false) {
        return false;
      }

      /* Stores could once pick "Free Delivery", which checkout never gave. */

      if (promotion.type !== "discount" && promotion.type !== "bogo") {
        return false;
      }

      /*
      * Invalid date strings should not accidentally activate a promotion.
      */

      if (promotion.startsAt) {
        const startsAt =
          new Date(promotion.startsAt);

        if (
          Number.isNaN(
            startsAt.getTime()
          ) ||
          now < startsAt
        ) {
          return false;
        }
      }

      if (promotion.endsAt) {
        const endsAt =
          new Date(promotion.endsAt);

        if (
          Number.isNaN(
            endsAt.getTime()
          ) ||
          now > endsAt
        ) {
          return false;
        }
      }

      return true;
    },

  /*
  |--------------------------------------------------------------------------
  | Get Discount Label
  |--------------------------------------------------------------------------
  */

  getLabel(
    promotion: Promotion | null | undefined
  ): string {
    if (!promotion) {
      return "";
    }

        switch (promotion.type) {
          case "discount":
      if (
        typeof promotion.discountPercentage ===
          "number" &&
        promotion.discountPercentage > 0
      ) {
        return `${promotion.discountPercentage}% Off`;
      }

      if (
        typeof promotion.discountAmount ===
          "number" &&
        promotion.discountAmount > 0
      ) {
        return `$${promotion.discountAmount.toFixed(
          2
        )} Off`;
      }

      return "Discount";

      case "bogo":
        return "Buy 1, get 1 free";

      default:
        return "";
    }
  },

  /**
   * Returns the price a customer pays for an active discount promotion.
   * Regular product.price is never modified by a promotion.
   */
  getDiscountedPrice(
    price: number,
    promotion: Promotion | null | undefined
  ): number {
    if (
      !this.isActive(promotion) ||
      promotion?.type !== "discount" ||
      price <= 0
    ) {
      return price;
    }

    const discountedPrice = promotion.discountPercentage && promotion.discountPercentage > 0
      ? price * (1 - promotion.discountPercentage / 100)
      : price - Math.max(promotion.discountAmount ?? 0, 0);
    const cents = Math.round(discountedPrice * 100);

    /* A discount as large as the price is a mistake, so it is ignored. */
    return cents > 0 ? cents / 100 : price;
  },

  /** Every second one is free. */
  isBuyOneGetOne(promotion: Promotion | null | undefined): boolean {
    return promotion?.type === "bogo" && this.isActive(promotion);
  },

  /** What a sale does to this product today, in a few words. Empty without one. */
  getOffer({price, promotion}: {price: number; promotion?: Promotion | null}): string {
    return this.isBuyOneGetOne(promotion) || this.getDiscountedPrice(price, promotion) < price
      ? this.getLabel(promotion)
      : "";
  },
};
