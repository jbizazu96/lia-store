import {normalizeOrderDeliveryPolicy, type OrderDeliveryPolicy} from "@shared/delivery/orderDeliveryPolicy";
import type {OrderPricing} from "@shared/delivery/orderQuote";
import {hasValidRouteCoordinates} from "@shared/delivery/routing";
import {describeStoreDelivery, type StoreDelivery} from "@shared/delivery/storeDelivery";
import type {MarketplacePricingBootstrap} from "@shared/types/marketplacePricing";
import type {Store} from "@shared/types/store";
import {callFunction} from "@/lib/firebase";
import {cached, forgetAll} from "@/services/cache";

const ROUTE_CACHE_MS = 6 * 60 * 60_000;
const PRICING_CACHE_MS = 30_000;
/* The server's limits per request. */
const ROUTES_PER_REQUEST = 50;
const PRICES_PER_REQUEST = 100;

interface Destination {
  latitude: number;
  longitude: number;
}

function batches<T>(items: T[], size: number): T[][] {
  return Array.from({length: Math.ceil(items.length / size)}, (_, index) =>
    items.slice(index * size, (index + 1) * size));
}

/* Prices depend on the customer's zone, so they are kept per customer and address. */
async function getPricing(
  uid: string,
  storeIds: string[],
  address: Destination | null,
): Promise<MarketplacePricingBootstrap> {
  const parts = await Promise.all(batches(storeIds, PRICES_PER_REQUEST).map((ids) =>
    cached(`pricing:${uid}:${address?.latitude},${address?.longitude}:${ids.join()}`, PRICING_CACHE_MS, () =>
      callFunction<MarketplacePricingBootstrap>("getMarketplacePricing", {storeIds: ids}))));
  return {
    policy: parts[0].policy,
    orderDeliveryPolicy: normalizeOrderDeliveryPolicy(parts[0].orderDeliveryPolicy),
    byStoreId: Object.assign({}, ...parts.map((part) => part.byStoreId)),
    firstOrderFreeDelivery: parts[0].firstOrderFreeDelivery === true,
  };
}

/* Driving distances from Google, through the server. Each one costs money. */
async function getDistances(stores: Store[], to: Destination): Promise<Map<string, number>> {
  const parts = await Promise.all(batches(stores, ROUTES_PER_REQUEST).map((group) => {
    /* A new address or a store that moved gets a new distance. */
    const places = group.map((store) => `${store.id}@${store.latitude},${store.longitude}`);
    return cached(`routes:${to.latitude},${to.longitude}:${places.join()}`, ROUTE_CACHE_MS, () =>
      callFunction<{routes: {storeId: string; distanceMiles: number}[]}>("getStoreDeliveryRoutes", {
        storeIds: group.map((store) => store.id),
        destination: {latitude: to.latitude, longitude: to.longitude},
      }));
  }));
  return new Map(parts.flatMap(({routes}) =>
    routes.map((route) => [route.storeId, route.distanceMiles] as const)));
}

/* Fee, time and reach for each store. A store without a route is left out. */
export async function getStoreDeliveries(
  uid: string,
  stores: Store[],
  address: Destination,
): Promise<Map<string, StoreDelivery>> {
  const reachable = stores
    .filter(hasValidRouteCoordinates)
    .sort((first, second) => first.id.localeCompare(second.id));
  if (reachable.length === 0 || !hasValidRouteCoordinates(address)) return new Map();
  const [pricing, distances] = await Promise.all([
    getPricing(uid, reachable.map((store) => store.id), address),
    getDistances(reachable, address),
  ]);
  return new Map([...distances].map(([storeId, distance]) =>
    [storeId, describeStoreDelivery(storeId, distance, pricing)]));
}

/* After an order, the next one may cost more: first-order delivery is free only once. */
export function forgetPrices(): void {
  forgetAll("pricing:");
}

export interface StoreOrderPricing extends OrderPricing {
  orderDeliveryPolicy: OrderDeliveryPolicy;
}

/*
 * Everything needed to price an order from one store. `knownDistance` saves
 * paying Google for a route the store list has already asked for.
 */
export async function getOrderPricing(
  uid: string,
  store: Store,
  address: Destination | null,
  knownDistance?: number,
): Promise<StoreOrderPricing> {
  const [pricing, defaults, distanceMiles] = await Promise.all([
    getPricing(uid, [store.id], address),
    /* Asked for one store, the server puts that store's prices in `policy`. */
    cached("pricing:default", PRICING_CACHE_MS, () =>
      callFunction<MarketplacePricingBootstrap>("getMarketplacePricing", {storeIds: []})),
    address
      ? knownDistance ?? getDistances([store], address).then((distances) => distances.get(store.id))
      : null,
  ]);
  const applicable = pricing.byStoreId[store.id];
  if (!applicable || distanceMiles === undefined) throw new Error("The order could not be priced.");
  return {
    store: applicable,
    defaultPolicy: defaults.policy,
    distanceMiles,
    firstOrder: pricing.firstOrderFreeDelivery,
    orderDeliveryPolicy: pricing.orderDeliveryPolicy,
  };
}
