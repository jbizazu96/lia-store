"use client";

import {useEffect} from "react";
import {useRouter} from "next/navigation";
import {useAuth} from "@/context/AuthContext";
import {useCart} from "@/context/CartContext";
import {useCartPricing} from "@/hooks/useCartPricing";
import {useCartStoreStatus} from "@/hooks/useCartStoreStatus";
import {useApplicableMarketplacePricing, useMarketplacePricingPolicy} from "@/hooks/useMarketplacePricingPolicy";
import {signInLink} from "@/services/auth/nextPage";
import {isPickupLocationAllowed} from "@/services/pricing/pickupAvailability";

/**
 * What the cart costs and whether it can be ordered, for the cart at the
 * side and the cart beside a store. Checkout asks the server again with trusted prices.
 */
export function useCartCheckout() {
  const router = useRouter();
  /* Fees depend on the address, so a guest sees them after signing in. */
  const guest = !useAuth().user;
  const {items, totalPrice, isLoading, fulfillmentType, setFulfillmentType} = useCart();
  const storeId = items[0]?.storeId;
  const policy = useMarketplacePricingPolicy(storeId);
  const defaultPolicy = useMarketplacePricingPolicy();
  const applicable = useApplicableMarketplacePricing(storeId);
  const {loading: storeLoading, isOpen, store, error: storeError} = useCartStoreStatus({storeId});
  const prices = useCartPricing({subtotal: totalPrice, storeId, fulfillmentType});
  const {distanceMiles, deliveryError, subtotal} = prices;

  const pickupZone = applicable?.pickupDecision?.allowed === true;
  const pickupKnown = !guest && (pickupZone || distanceMiles !== null || (applicable !== null && deliveryError !== null));
  const pickupNearEnough = isPickupLocationAllowed(defaultPolicy, pickupZone, distanceMiles);
  const pickupOffered = defaultPolicy?.pickupEnabled === true && (applicable?.storePickupEnabled ?? store?.pickupEnabled === true);
  const pickupAvailable = pickupOffered && pickupNearEnough;
  const anyDistance = applicable?.decision?.zoneAccessType === "customer_order_zone";
  const deliveryAvailable = applicable?.decision?.allowed === true
    && (anyDistance || (distanceMiles !== null && distanceMiles <= (policy?.maxRadiusMiles ?? 0)));
  const deliveryKnown = applicable !== null && (anyDistance || distanceMiles !== null || Boolean(deliveryError));
  const pickupOnly = !guest && pickupAvailable && deliveryKnown && !deliveryAvailable;
  const mayPickUp = pickupOffered && (!pickupKnown || pickupNearEnough);

  const minimumCents = fulfillmentType === "pickup" ? defaultPolicy?.pickupMinimumOrderCents : policy?.defaultMinimumOrderCents;
  const missing = Math.max(0, (minimumCents ?? 0) / 100 - subtotal);

  useEffect(() => {
    if (fulfillmentType === "delivery" && pickupOnly) setFulfillmentType("pickup");
    else if (storeId && !storeLoading && defaultPolicy && fulfillmentType === "pickup" && !mayPickUp) setFulfillmentType("delivery");
  }, [defaultPolicy, fulfillmentType, mayPickUp, pickupOnly, setFulfillmentType, storeId, storeLoading]);

  /* Why it can't be ordered now. Empty when it can. */
  const problem = storeError
    || (!isOpen ? "This store is closed now. You can order when it opens again." : "")
    || (guest ? "" : deliveryError || (missing > 0 ? `Add $${missing.toFixed(2)} more to reach the minimum order.` : ""));

  return {
    ...prices,
    guest,
    storeId,
    loading: isLoading,
    /* Until then there are no fees to show. */
    pricesReady: policy !== null && !prices.isCalculatingDelivery && (distanceMiles !== null || deliveryError !== null),
    mayPickUp,
    pickupOnly,
    minimumMissing: guest ? 0 : missing,
    problem,
    checkOut: () => {
      if (navigator.onLine) router.push(guest ? signInLink("/checkout") : "/checkout");
    },
  };
}
