"use client";

import {useEffect} from "react";
import {FulfillmentSwitch} from "@/components/customer/cart/CartCard";
import {
  useApplicableMarketplacePricing,
  useMarketplacePricingPolicy,
} from "@/hooks/useMarketplacePricingPolicy";
import type {FulfillmentType} from "@/types/fulfillment";
import {isPickupLocationAllowed} from "@/services/pricing/pickupAvailability";

interface CustomerFulfillmentSelectorProps {
  fulfillmentType: FulfillmentType;
  onChange: (value: FulfillmentType) => void;
  storeId: string;
  storePickupEnabled: boolean;
  distanceMiles: number | null;
  deliveryAvailable: boolean;
  compact?: boolean;
  /* Only the switch; the page itself says what the choice means. */
  plain?: boolean;
}

export function CustomerFulfillmentSelector({
  fulfillmentType,
  onChange,
  storeId,
  storePickupEnabled,
  distanceMiles,
  deliveryAvailable,
  compact = false,
  plain = false,
}: CustomerFulfillmentSelectorProps) {
  const policy = useMarketplacePricingPolicy();
  const applicablePricing = useApplicableMarketplacePricing(storeId);
  const effectiveStorePickupEnabled =
    applicablePricing?.storePickupEnabled ?? storePickupEnabled;
  const pickupAvailable =
    policy?.pickupEnabled === true &&
    effectiveStorePickupEnabled &&
    isPickupLocationAllowed(
      policy,
      applicablePricing?.pickupDecision?.allowed === true,
      distanceMiles,
    );

  useEffect(() => {
    if (
      fulfillmentType === "delivery" &&
      !deliveryAvailable &&
      pickupAvailable
    ) {
      onChange("pickup");
      return;
    }
    if (
      fulfillmentType === "pickup" &&
      applicablePricing &&
      !pickupAvailable
    ) {
      onChange("delivery");
    }
  }, [applicablePricing, deliveryAvailable, fulfillmentType, onChange, pickupAvailable]);

  if (!pickupAvailable) return null;

  return (
    <section className={plain ? "" : compact ? "my-3" : "mx-auto mt-4 max-w-2xl px-4"} aria-label="Fulfillment method">
      <FulfillmentSwitch chosen={fulfillmentType} onChoose={onChange} mayDeliver={deliveryAvailable} mayPickUp />
      {!plain && fulfillmentType === "pickup" && (
        <p className="mt-2 text-center text-xs font-medium text-slate-500">
          {deliveryAvailable
            ? `You pick it up at the store, without a delivery fee.`
            : "This store can't deliver to your address. You can pick the order up."}
        </p>
      )}
    </section>
  );
}
