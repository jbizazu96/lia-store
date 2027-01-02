"use client";

import {useEffect, useMemo, useState} from "react";
import {useCustomerAddress} from "@/context/CustomerAddressContext";
import {storeMapper} from "@/mappers/storeMapper";
import {getCachedStoreDeliveryRoutes} from "@/services/delivery/deliveryRoutesClientService";
import {calculateDeliveryFee, getDeliveryFeeDisplay} from "@/services/delivery/deliveryPricing";
import {getEstimatedTime, getEstimatedTimeNumber} from "@/services/delivery/distance";
import {hasValidRouteCoordinates} from "@/services/delivery/routing";
import {startCustomerPerformanceTrace} from "@/services/performance/customerPerformanceService";
import {marketplacePricingClientService, type MarketplacePricingPolicy} from "@/services/pricing/marketplacePricingClientService";
import {isStoreCustomerVisible} from "@/services/store/storeAvailability";
import {storeService, type StoreCatalogCursor} from "@/services/store/storeService";
import type {Store} from "@/types/store";
import type {CustomerStore} from "@/types/view-models/customerStore";

const MISSING_DISTANCES = "Some stores could not be shown because their delivery distance could not be calculated.";
type Bootstrap = Awaited<ReturnType<typeof marketplacePricingClientService.getHomeBootstrap>>;

/* Before the distances are known, and without an address: nothing made up. */
export const withoutDistance = (store: Store): CustomerStore => storeMapper.toCustomerStore(store, {
  distance: 0,
  deliveryFee: 0,
  deliveryFeeDisplay: "",
  estimatedPrepTime: 0,
  estimatedDeliveryTime: "",
  categories: [],
  promotions: [],
  isFavorite: false,
  maxDeliveryMiles: Number.MAX_SAFE_INTEGER,
  zoneAccessAllowed: true,
  zoneAccessType: "default_pricing",
  pickupZoneAccessAllowed: false,
});

export function withDistance(store: Store, distance: number, bootstrap: Bootstrap): CustomerStore {
  const applicable = bootstrap.byStoreId[store.id];
  const policy = applicable?.policy ?? bootstrap.policy;
  const limited = applicable?.decision?.zoneAccessType !== "customer_order_zone";
  return storeMapper.toCustomerStore(store, {
    distance,
    deliveryFee: calculateDeliveryFee(distance, 0, policy, policy.peakSurchargeEnabled, limited).deliveryFee,
    deliveryFeeDisplay: getDeliveryFeeDisplay(distance, policy, limited),
    estimatedPrepTime: getEstimatedTimeNumber(distance, bootstrap.orderDeliveryPolicy),
    estimatedDeliveryTime: getEstimatedTime(distance, bootstrap.orderDeliveryPolicy),
    categories: [],
    promotions: [],
    isFavorite: false,
    maxDeliveryMiles: policy.maxRadiusMiles,
    zoneAccessAllowed: applicable?.decision?.allowed ?? true,
    zoneAccessType: applicable?.decision?.zoneAccessType ?? "default_pricing",
    pickupZoneAccessAllowed: applicable?.pickupDecision?.allowed ?? false,
    storePickupEnabled: applicable?.storePickupEnabled ?? store.pickupEnabled === true,
  });
}

export const deliversHere = (store: CustomerStore) =>
  store.zoneAccessAllowed && (store.zoneAccessType === "customer_order_zone" || store.distance <= store.maxDeliveryMiles);

const nearestFirst = (first: CustomerStore, second: CustomerStore) => first.distance - second.distance;

/** Every store for Home: the ones that deliver here, nearest first, and the ones farther away. */
export function useHomeStores() {
  const {location, ready: addressReady, failed: addressFailed} = useCustomerAddress();
  const [stores, setStores] = useState<Store[]>([]);
  const [storesReady, setStoresReady] = useState(false);
  const [cursor, setCursor] = useState<StoreCatalogCursor | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [problem, setProblem] = useState("");
  const [found, setFound] = useState<{near: CustomerStore[]; far: CustomerStore[]; policy: MarketplacePricingPolicy | null} | null>(null);

  const [generalPolicy, setGeneralPolicy] = useState<MarketplacePricingPolicy | null>(null);

  useEffect(() => {
    let active = true;
    const trace = startCustomerPerformanceTrace("customer_home_catalog");
    void storeService.getStoresPage(null, 40)
      .then((page) => {
        if (!active) return;
        setStores(page.stores);
        setCursor(page.nextCursor);
        setHasMore(page.hasMore);
        trace.stop({status: "success", store_count: String(page.stores.length)});
      })
      .catch((error) => {
        console.error("Unable to load the store catalog:", error);
        if (active) setProblem("We could not load stores. Please try again.");
        trace.stop({status: "error"});
      })
      .finally(() => {
        if (active) setStoresReady(true);
      });
    return () => {
      active = false;
      trace.stop({status: "cancelled"});
    };
  }, []);

  const lat = location?.lat;
  const lng = location?.lng;
  useEffect(() => {
    if (!storesReady || lat === undefined || lng === undefined) return;
    let active = true;

    const measure = async () => {
      const trace = startCustomerPerformanceTrace("customer_home_store_discovery");
      try {
        const visible = stores.filter((store) => isStoreCustomerVisible(store) && hasValidRouteCoordinates(store));
        if (visible.length === 0) {
          if (active) setFound({near: [], far: [], policy: null});
          trace.stop({store_count: "0"});
          return;
        }
        const bootstrap = await marketplacePricingClientService.getHomeBootstrap(visible.map(({id}) => id));
        const measured = async (some: Store[]) => {
          if (some.length === 0) return [];
          const routes = await getCachedStoreDeliveryRoutes(
            some.map(({id, latitude, longitude}) => ({id, latitude, longitude})),
            {latitude: lat, longitude: lng},
          );
          const miles = new Map(routes.map((route) => [route.storeId, route.distanceMiles]));
          const results = some.flatMap((store) => {
            const distance = miles.get(store.id);
            return distance === undefined ? [] : [withDistance(store, distance, bootstrap)];
          });
          if (active && results.length < some.length) setProblem(MISSING_DISTANCES);
          return results.sort(nearestFirst);
        };
        const outside = (store: Store) => bootstrap.byStoreId[store.id]?.decision?.allowed === false;
        const first = await measured(visible.filter((store) => !outside(store)));
        if (!active) return;
        const near = first.filter(deliversHere);
        const far = first.filter((store) => !deliversHere(store));
        setFound({near, far, policy: bootstrap.policy});

        /* Stores outside the customer's zones come after, so that they don't delay the others. */
        const others = await measured(visible.filter(outside));
        if (!active) return;
        setFound({near, far: [...far, ...others].sort(nearestFirst), policy: bootstrap.policy});
        trace.stop({stage: "complete", store_count: String(first.length + others.length)});
      } catch (error) {
        console.error("Unable to work out the delivery distances:", error);
        trace.stop({status: "error"});
        if (active) setProblem("We could not load delivery availability. Please try again.");
      }
    };
    void measure();
    return () => {
      active = false;
    };
  }, [storesReady, stores, lat, lng]);

  /* Without an address no prices are asked for, but pickup may still be off everywhere. */
  const withoutAddress = addressReady && !location;
  useEffect(() => {
    if (!withoutAddress) return;
    let active = true;
    marketplacePricingClientService.getPolicy()
      .then((policy) => {
        if (active) setGeneralPolicy(policy);
      })
      .catch((error) => console.warn("Unable to load the pickup settings:", error));
    return () => {
      active = false;
    };
  }, [withoutAddress]);

  const loadMore = async () => {
    if (!cursor || !hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await storeService.getStoresPage(cursor, 40);
      setStores((current) => {
        const known = new Set(current.map(({id}) => id));
        return [...current, ...page.stores.filter(({id}) => !known.has(id))];
      });
      setCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (error) {
      console.error("Unable to load more stores:", error);
      setProblem("We could not load more stores. Please try again.");
    } finally {
      setLoadingMore(false);
    }
  };

  const unmeasured = useMemo(() => stores.filter(isStoreCustomerVisible).map(withoutDistance), [stores]);
  const known = location !== null && found !== null;
  return {
    ready: storesReady && addressReady,
    /* Whether distances, times and fees may be shown. */
    known,
    withoutAddress,
    near: known ? found.near : unmeasured,
    far: known ? found.far : [],
    policy: known ? found.policy : generalPolicy,
    problem: problem || (addressFailed ? "We could not load your delivery address. Please try again." : ""),
    hasMore,
    loadingMore,
    loadMore,
  };
}
