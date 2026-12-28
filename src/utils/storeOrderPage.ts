import type {Order} from "@/types/order";

function orderTime(order: Order): number {
  return (order.payment?.paidAt ?? order.createdAt).getTime();
}

/**
 * Refreshes one page of orders with live data. Orders that belong to other
 * pages are left out; only orders newer than page 1 are added, at its top.
 */
export function applyLiveOrders(pageOrders: Order[], liveOrders: Order[], isFirstPage: boolean): Order[] {
  const live = new Map(liveOrders.map((order) => [order.id, order]));
  const refreshed = pageOrders.map((order) => {
    const update = live.get(order.id);
    return update ? {...order, ...update, storeFinancials: order.storeFinancials} : order;
  });
  if (!isFirstPage) return refreshed;

  const onPage = new Set(pageOrders.map((order) => order.id));
  const newestTime = pageOrders.length > 0 ? orderTime(pageOrders[0]) : Number.NEGATIVE_INFINITY;
  const arrivals = liveOrders
    .filter((order) => !onPage.has(order.id) && orderTime(order) > newestTime)
    .sort((left, right) => orderTime(right) - orderTime(left));
  return [...arrivals, ...refreshed];
}
