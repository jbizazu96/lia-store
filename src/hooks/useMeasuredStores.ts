import {useEffect, useMemo, useState} from "react";
import {useCustomerAddress} from "@/context/CustomerAddressContext";
import {withDistance, withoutDistance} from "@/hooks/useHomeStores";
import {getCachedStoreDeliveryRoutes} from "@/services/delivery/deliveryRoutesClientService";
import {hasValidRouteCoordinates} from "@/services/delivery/routing";
import {marketplacePricingClientService} from "@/services/pricing/marketplacePricingClientService";
import type {Store} from "@/types/store";
import type {CustomerStore} from "@/types/view-models/customerStore";

/** Stores found one by one, such as by a search, with their distance, time and fee once those are known. */
export function useMeasuredStores(stores: Store[]) {
  const {location, ready} = useCustomerAddress();
  const [measured, setMeasured] = useState<Record<string, CustomerStore>>({});
  /* Asked for, whether or not an answer came. */
  const [done, setDone] = useState<Record<string, true>>({});
  const lat = location?.lat;
  const lng = location?.lng;

  useEffect(() => {
    if (lat === undefined || lng === undefined) return;
    const open = stores.filter(({id}) => !done[id]);
    if (open.length === 0) return;
    let active = true;
    const placed = open.filter(hasValidRouteCoordinates);
    Promise.all(placed.length === 0 ? [null, []] as const : [
      marketplacePricingClientService.getHomeBootstrap(placed.map(({id}) => id)),
      getCachedStoreDeliveryRoutes(placed.map(({id, latitude, longitude}) => ({id, latitude, longitude})), {latitude: lat, longitude: lng}),
    ])
      .then(([bootstrap, routes]) => {
        if (!active || !bootstrap) return;
        const miles = new Map(routes.map(({storeId, distanceMiles}) => [storeId, distanceMiles]));
        setMeasured((current) => ({...current, ...Object.fromEntries(placed.flatMap((store) => {
          const distance = miles.get(store.id);
          return distance === undefined ? [] : [[store.id, withDistance(store, distance, bootstrap)]];
        }))}));
      })
      /* The stores are still worth showing; opening one works it out again. */
      .catch((error) => console.error("Unable to work out the delivery distances:", error))
      .finally(() => {
        if (active) setDone((current) => ({...current, ...Object.fromEntries(open.map(({id}) => [id, true as const]))}));
      });
    return () => { active = false; };
  }, [stores, done, lat, lng]);

  return useMemo(() => new Map(stores.map((store) => [store.id, {
    store: measured[store.id] ?? withoutDistance(store),
    delivery: measured[store.id] ? "ready" as const : !ready || (location && !done[store.id]) ? "loading" as const : "no-address" as const,
  }])), [stores, measured, done, ready, location]);
}
