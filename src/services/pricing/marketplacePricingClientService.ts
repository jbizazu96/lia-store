import {httpsCallable} from "@/lib/serverFunctions";
import {auth, functions} from "@/lib/firebase";
import {loadCached} from "@/services/cache/clientDataCache";
import {normalizeOrderDeliveryPolicy, type OrderDeliveryPolicy} from "../../../shared/delivery/orderDeliveryPolicy";

import type {
  ApplicableMarketplacePricing,
  MarketplacePricingBootstrap,
  MarketplacePricingPolicy,
} from "../../../shared/types/marketplacePricing";

export type * from "../../../shared/types/marketplacePricing";

const MAX_STORES_PER_PRICING_REQUEST = 100;

async function pricingRequest(storeIds: string[]): Promise<MarketplacePricingBootstrap> {
  const normalizedIds = [...new Set(storeIds)].sort();
  const customerCacheKey = auth.currentUser?.uid ?? "anonymous";
  return loadCached(
    `marketplace-pricing:v3:${customerCacheKey}:${normalizedIds.join(",") || "default"}`,
    async () => {
      const callable = httpsCallable<
          {storeIds: string[]},
          MarketplacePricingBootstrap
        >(functions, "getMarketplacePricing");
      const batches: string[][] = [];
      if (normalizedIds.length === 0) batches.push([]);
      for (let start = 0; start < normalizedIds.length; start += MAX_STORES_PER_PRICING_REQUEST) {
        batches.push(normalizedIds.slice(start, start + MAX_STORES_PER_PRICING_REQUEST));
      }
      const responses = await Promise.all(
        batches.map((batch) => callable({storeIds: batch})),
      );
      const first = responses[0].data;
      /* First order: with no minimum for free delivery, every page shows it as free, as checkout charges it. */
      const shown = (policy: MarketplacePricingPolicy): MarketplacePricingPolicy =>
        first.firstOrderFreeDelivery ? {...policy, freeDeliveryMinimumCents: 0} : policy;
      return {
        policy: shown(first.policy),
        orderDeliveryPolicy: normalizeOrderDeliveryPolicy(first.orderDeliveryPolicy),
        byStoreId: Object.fromEntries(responses.flatMap((response) => Object.entries(response.data.byStoreId)
          .map(([storeId, pricing]) => [storeId, {...pricing, policy: shown(pricing.policy)}]))),
      };
    },
    {ttlMs: 30_000},
  );
}

export const marketplacePricingClientService = {
  getPolicy: async (storeId?: string): Promise<MarketplacePricingPolicy> => {
    return (await pricingRequest(storeId ? [storeId] : [])).policy;
  },
  getApplicablePricing: async (storeId: string): Promise<ApplicableMarketplacePricing> => {
    const result = await pricingRequest([storeId]);
    return result.byStoreId[storeId] ?? {
      policy: result.policy,
      decision: null,
      pickupDecision: null,
      storePickupEnabled: false,
    };
  },
  getApplicablePricingForStores: async (storeIds: string[]): Promise<Record<string, ApplicableMarketplacePricing>> => {
    if (storeIds.length === 0) return {};
    return (await pricingRequest(storeIds)).byStoreId;
  },
  getHomeBootstrap: pricingRequest,
  getOrderDeliveryPolicy: async (storeId?: string): Promise<OrderDeliveryPolicy> =>
    (await pricingRequest(storeId ? [storeId] : [])).orderDeliveryPolicy,
};
