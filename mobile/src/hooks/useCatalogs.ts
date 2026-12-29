import {useCallback, useMemo} from "react";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useLoad} from "@/hooks/useLoad";
import {forgetStorePreview, getStorePreview, type StorePreview} from "@/services/catalog";
import type {StoreCatalog} from "@/utils/home";
import {sortStores} from "@/utils/stores";

/* Each store is one server request, so only the nearest ones are asked. */
const MAX_STORES = 6;
const NOTHING: StorePreview = {categories: [], onSale: []};

/* What the nearest stores sell. Undefined while loading. */
export function useCatalogs() {
  const {stores, deliveries} = useMarketplace();
  const nearest = useMemo(
    () => sortStores(stores ?? [], deliveries).slice(0, MAX_STORES),
    [stores, deliveries],
  );
  const ids = nearest.map(({id}) => id).sort().join(",");

  const {data, reload} = useLoad(`catalogs ${ids}`, async () => {
    const answers = await Promise.all(ids.split(",").filter(Boolean).map(async (id) => {
      try {
        return [id, await getStorePreview(id)] as const;
      } catch (error) {
        /* One store that fails must not hide the others. */
        console.warn(`Unable to load store ${id}`, error);
        return [id, NOTHING] as const;
      }
    }));
    return new Map<string, StorePreview>(answers);
  });

  const catalogs = useMemo<StoreCatalog[] | undefined>(() => stores && data
    ? nearest.map((store) => ({store, ...(data.get(store.id) ?? NOTHING)}))
    : undefined, [stores, nearest, data]);

  const refresh = useCallback(() => {
    ids.split(",").forEach(forgetStorePreview);
    return reload();
  }, [ids, reload]);

  return {catalogs, refresh};
}
