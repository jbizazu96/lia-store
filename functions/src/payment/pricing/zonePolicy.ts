import {parseMarketplacePricingPolicy, type MarketplacePricingPolicy} from "./marketplacePricingPolicy";

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

/* The prices and the farthest delivery of one zone. Pickup is the same everywhere. */
export function zonePolicy(
  zone: FirebaseFirestore.DocumentSnapshot | undefined,
  defaultPolicy: MarketplacePricingPolicy,
): MarketplacePricingPolicy {
  if (!zone?.exists || zone.get("isActive") !== true) return defaultPolicy;
  const maximumRouteMiles = zone.get("maximumRouteMiles");
  try {
    const policy = parseMarketplacePricingPolicy(record(zone.get("pricingPolicy")));
    return {
      ...policy,
      ...(typeof maximumRouteMiles === "number" ? {maxRadiusMiles: maximumRouteMiles} : {}),
      pickupEnabled: defaultPolicy.pickupEnabled,
      pickupMaximumDistanceMiles: defaultPolicy.pickupMaximumDistanceMiles,
      pickupMinimumOrderCents: defaultPolicy.pickupMinimumOrderCents,
      pickupPreparationMinutes: defaultPolicy.pickupPreparationMinutes,
      pickupServiceFeeRate: defaultPolicy.pickupServiceFeeRate,
      pickupMinimumServiceFeeCents: defaultPolicy.pickupMinimumServiceFeeCents,
      pickupMaximumServiceFeeCents: defaultPolicy.pickupMaximumServiceFeeCents,
    };
  } catch {
    return typeof maximumRouteMiles === "number"
      ? {...defaultPolicy, maxRadiusMiles: maximumRouteMiles}
      : defaultPolicy;
  }
}
