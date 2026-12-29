/*
 * What an order will cost before tax and tip, and whether it can be placed.
 * Follows the server's rules, in whole cents, so the customer sees the same
 * numbers they are charged. The server still decides.
 */
import type {FulfillmentType} from "../types/fulfillment";
import type {ApplicableMarketplacePricing, MarketplacePricingPolicy} from "../types/marketplacePricing";
import {isPickupLocationAllowed} from "./pickupAvailability";

export interface OrderPricing {
  /* This store's prices for this customer. */
  store: ApplicableMarketplacePricing;
  /* Pickup always uses LIA's default prices. */
  defaultPolicy: MarketplacePricingPolicy;
  /* Null when the customer has no address yet. */
  distanceMiles: number | null;
  /* The customer's first order: LIA pays the delivery fee. */
  firstOrder?: boolean;
}

/* Why this order can't be delivered or picked up; "" when it can. */
export function fulfillmentProblem(type: FulfillmentType, pricing: OrderPricing): string {
  const {store, defaultPolicy, distanceMiles} = pricing;
  if (type === "delivery") {
    if (distanceMiles === null) return "";
    if (!store.decision?.allowed) return "This store doesn't deliver to your address.";
    const anyDistance = store.decision.zoneAccessType === "customer_order_zone";
    return anyDistance || distanceMiles <= store.policy.maxRadiusMiles
      ? ""
      : "This store is too far away for delivery.";
  }
  if (!defaultPolicy.pickupEnabled) return "Pickup isn't available right now.";
  if (!store.storePickupEnabled) return "This store doesn't offer pickup.";
  if (isPickupLocationAllowed(defaultPolicy, store.pickupDecision?.allowed === true, distanceMiles)) return "";
  return distanceMiles === null
    ? "Add your address so we can check the pickup distance."
    : "This store is too far away for pickup.";
}

export interface OrderQuote {
  deliveryFeeCents: number;
  /* The delivery fee LIA pays instead of the customer. */
  waivedDeliveryFeeCents: number;
  serviceFeeCents: number;
  minimumCents: number;
  /* How much more the customer must add to reach the minimum. */
  missingCents: number;
}

export function quoteOrder(type: FulfillmentType, subtotalCents: number, pricing: OrderPricing): OrderQuote {
  const pickup = type === "pickup";
  const policy = pickup ? pricing.defaultPolicy : pricing.store.policy;
  const [rate, lowest, highest] = pickup
    ? [policy.pickupServiceFeeRate, policy.pickupMinimumServiceFeeCents, policy.pickupMaximumServiceFeeCents]
    : [policy.serviceFeeRate, policy.minimumServiceFeeCents, policy.maximumServiceFeeCents];
  const minimumCents = pickup ? policy.pickupMinimumOrderCents : policy.defaultMinimumOrderCents;

  let deliveryFeeCents = 0;
  if (!pickup && subtotalCents < policy.freeDeliveryMinimumCents) {
    const extraMiles = Math.max((pricing.distanceMiles ?? 0) - policy.baseDistanceMiles, 0);
    deliveryFeeCents = policy.baseDeliveryFeeCents
      + Math.round(extraMiles * policy.costPerMileCents)
      + (policy.peakSurchargeEnabled ? policy.peakSurchargeCents : 0);
  }
  return {
    deliveryFeeCents: pricing.firstOrder ? 0 : deliveryFeeCents,
    waivedDeliveryFeeCents: pricing.firstOrder ? deliveryFeeCents : 0,
    serviceFeeCents: Math.max(lowest, Math.min(Math.round(subtotalCents * rate), highest)),
    minimumCents,
    missingCents: Math.max(minimumCents - subtotalCents, 0),
  };
}
