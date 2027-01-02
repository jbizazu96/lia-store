import {pageSubject} from "@shared/notification/notificationRow";
import type {Store} from "@shared/types/store";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useLoad} from "@/hooks/useLoad";
import {cached} from "@/services/cache";
import {getProduct} from "@/services/catalog";
import {getOrderStoreId} from "@/services/orders";

const CACHE_MS = 30 * 60_000;

async function findStoreId(path: string): Promise<string> {
  const subject = pageSubject(path);
  if (!subject) return "";
  const {kind, id} = subject;
  if (kind === "store") return id;
  return cached(`store-of:${path}`, CACHE_MS, async () => kind === "order" ? getOrderStoreId(id) : (await getProduct(id))?.storeId ?? "");
}

/* The store that a notification's page is about. Undefined while loading, null for LIA's own news. */
export function useNotificationStore(path: string): Store | null | undefined {
  const {stores} = useMarketplace();
  const {data, failed} = useLoad(`store of ${path}`, () => findStoreId(path));
  if (failed || data === "") return null;
  if (data === undefined || !stores) return undefined;
  return stores.find(({id}) => id === data) ?? null;
}
