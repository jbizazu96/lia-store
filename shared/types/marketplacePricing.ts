import type {OrderDeliveryPolicy} from "../delivery/orderDeliveryPolicy";

export interface MarketplacePricingPolicy {
  maxRadiusMiles: number; baseDeliveryFeeCents: number; baseDistanceMiles: number; costPerMileCents: number; peakSurchargeEnabled: boolean; peakSurchargeCents: number;
  freeDeliveryMinimumCents: number; defaultMinimumOrderCents: number; serviceFeeRate: number; minimumServiceFeeCents: number; maximumServiceFeeCents: number;
  driverMinimumPayCents: number;
  pickupEnabled: boolean; pickupMaximumDistanceMiles: number; pickupMinimumOrderCents: number; pickupPreparationMinutes: number;
  pickupServiceFeeRate: number; pickupMinimumServiceFeeCents: number; pickupMaximumServiceFeeCents: number;
  freeDeliveryDriverIncentiveWithoutTipCents: number; freeDeliveryDriverIncentiveWithTipCents: number;
}
export type ZoneAccessType = "same_home_zone" | "store_service_zone" | "customer_order_zone" | "default_pricing" | "pickup";
export interface MarketplacePricingDecision {
  customerHomeZoneId: string | null; storeHomeZoneId: string | null; pricingZoneId: string | null; pricingZoneName: string; zoneAccessType: ZoneAccessType; allowed: boolean;
}
export interface ApplicableMarketplacePricing {
  policy: MarketplacePricingPolicy;
  decision: MarketplacePricingDecision | null;
  pickupDecision: MarketplacePricingDecision | null;
  storePickupEnabled: boolean;
}
export interface MarketplacePricingBootstrap {
  policy: MarketplacePricingPolicy;
  byStoreId: Record<string, ApplicableMarketplacePricing>;
  orderDeliveryPolicy: OrderDeliveryPolicy;
  /* This is the customer's first order, and LIA pays its delivery fee. */
  firstOrderFreeDelivery?: boolean;
}
