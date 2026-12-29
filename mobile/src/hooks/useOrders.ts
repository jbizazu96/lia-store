import type {Order} from "@shared/types/order";
import {useEffect, useRef, useState} from "react";
import {getOlderOrders, listenToOrders, ORDERS_PER_PAGE} from "@/services/orders";

/* Newest first. An order seen before stays listed when newer ones push it off the live page. */
function merge(current: Order[], incoming: Order[]): Order[] {
  const orders = new Map([...current, ...incoming].map((order) => [order.id, order]));
  return [...orders.values()].sort((first, second) => second.createdAt.getTime() - first.createdAt.getTime());
}

/* The customer's orders. The newest page is live; older ones load on request. */
export function useOrders(uid: string) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const pagedBack = useRef(false);
  const loading = useRef(false);

  useEffect(() => listenToOrders(
    uid,
    (newest) => {
      setOrders((current) => merge(current ?? [], newest));
      setFailed(false);
      if (!pagedBack.current) setHasMore(newest.length === ORDERS_PER_PAGE);
    },
    (error) => {
      console.warn("Unable to load orders", error);
      setFailed(true);
    },
  ), [uid, attempt]);

  async function loadMore() {
    const oldest = orders?.at(-1);
    if (!oldest || !hasMore || loading.current) return;
    loading.current = true;
    pagedBack.current = true;
    try {
      const older = await getOlderOrders(uid, oldest.createdAt);
      setOrders((current) => merge(current ?? [], older));
      setHasMore(older.length === ORDERS_PER_PAGE);
    } catch (error) {
      console.warn("Unable to load older orders", error);
    } finally {
      loading.current = false;
    }
  }

  return {orders, failed, hasMore, loadMore, retry: () => setAttempt((number) => number + 1)};
}
