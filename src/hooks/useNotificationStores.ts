import {useEffect, useRef, useState} from "react";
import {loadCached} from "@/services/cache/clientDataCache";
import {orderService} from "@/services/order/orderService";
import {productService} from "@/services/product/productService";
import {storeService} from "@/services/store/storeService";
import type {Store} from "@/types/store";
import {pageSubject} from "../../shared/notification/notificationRow";

const ORDER_CACHE_MS = 30 * 60_000;

/* The store that a page of the customer site is about. An order never changes its store. */
async function storeIdOf(path: string): Promise<string> {
  const subject = pageSubject(path);
  if (!subject) return "";
  const {kind, id} = subject;
  if (kind === "store") return id;
  if (kind === "product") return (await productService.getProduct(id))?.storeId ?? "";
  return loadCached(`store-of-order:${id}`, async () => (await orderService.getOrder(id))?.store.id ?? "", {ttlMs: ORDER_CACHE_MS});
}

/** The stores behind the pages that notifications lead to, by page. Null once there is none to show. */
export function useNotificationStores(paths: string[]): Record<string, Store | null> {
  const [stores, setStores] = useState<Record<string, Store | null>>({});
  const asked = useRef(new Set<string>());
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const key = [...new Set(paths)].join("\n");
  useEffect(() => {
    key.split("\n").filter((path) => path && !asked.current.has(path)).forEach((path) => {
      asked.current.add(path);
      storeIdOf(path)
        .then((id) => id ? storeService.getStore(id) : null)
        /* Such as an order that was removed: LIA's logo then stays. */
        .catch(() => null)
        .then((store) => { if (mounted.current) setStores((current) => ({...current, [path]: store})); });
    });
  }, [key]);
  return stores;
}
