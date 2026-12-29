/*
 * What delivery from one store looks like for one customer. An estimate for
 * browsing; checkout calculates the real price on the server.
 */
import type {MarketplacePricingBootstrap} from "../types/marketplacePricing";
import {calculateDeliveryFee} from "./deliveryPricing";
import {getEstimatedTime} from "./distance";

export interface StoreDelivery {
  distanceMiles: number;
  deliveryFee: number;
  estimatedTime: string;
  /* False when the store is outside the customer's zone or too far. */
  canDeliver: boolean;
}

export function describeStoreDelivery(
  storeId: string,
  distanceMiles: number,
  pricing: MarketplacePricingBootstrap,
): StoreDelivery {
  const applicable = pricing.byStoreId[storeId];
  const policy = applicable?.policy ?? pricing.policy;
  /* Customers with an order zone may order from it at any distance. */
  const isOrderZone = applicable?.decision?.zoneAccessType === "customer_order_zone";
  const {deliveryFee} = calculateDeliveryFee(
    distanceMiles,
    0,
    policy,
    policy.peakSurchargeEnabled,
    !isOrderZone,
  );
  return {
    distanceMiles,
    deliveryFee: pricing.firstOrderFreeDelivery ? 0 : deliveryFee,
    estimatedTime: getEstimatedTime(distanceMiles, pricing.orderDeliveryPolicy),
    canDeliver: (applicable?.decision?.allowed ?? true)
      && (isOrderZone || distanceMiles <= policy.maxRadiusMiles),
  };
}
