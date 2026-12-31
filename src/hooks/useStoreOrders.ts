"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import {collection, limit, onSnapshot, orderBy, query, where} from "firebase/firestore";
import {auth, db} from "@/lib/firebase";
import {mapFirestoreOrder, mapOrderData} from "@/mappers/orderMapper";
import {lastStorePage, storeWorkspaceClientService} from "@/services/store/storeWorkspaceClientService";
import {useStoreWorkspace} from "@/context/StoreWorkspaceContext";
import type {Order} from "@/types/order";
import {applyLiveOrders} from "@/utils/storeOrderPage";

export const STORE_ORDERS_PAGE_SIZE = 15;
/* What the page asks for when it opens. One extra order reveals whether another page exists. */
export const STORE_ORDERS_FIRST_PAGE = {pageSize: STORE_ORDERS_PAGE_SIZE + 1, status: "all", search: ""};
const EXPORT_PAGE_SIZE = 50;
const MAX_EXPORT_REQUESTS = 40;

const activeStatuses = ["pending", "accepted", "preparing", "ready_for_pickup"];
const emptyStats = {total: 0, pending: 0, accepted: 0, preparing: 0, readyForPickup: 0, outForDelivery: 0, completed: 0, cancelled: 0};

function isTransientDeadline(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error && typeof error.code === "string" ? error.code : "";
  return code === "deadline-exceeded" || code === "functions/deadline-exceeded" || code.endsWith("/deadline-exceeded");
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

export function useStoreOrders(options: {status?: string; search?: string; from?: string; to?: string} = {}) {
  const {entry, loading: workspaceLoading} = useStoreWorkspace();
  const status = options.status ?? "all";
  const search = options.search?.trim() ?? "";
  const from = options.from ?? "";
  const to = options.to ?? "";
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [historyOrders, setHistoryOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState(emptyStats);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  /* pageCursors[n] is the last order before page n + 1. */
  const pageCursors = useRef<Array<string | undefined>>([undefined]);
  const reloadedForOrder = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [needsStoreSetup, setNeedsStoreSetup] = useState(false);
  const requestId = useRef(0);
  const hasLoadedOnce = useRef(false);
  const workspaceStoreId = entry?.store?.id ?? null;
  const hasStore = entry?.hasStore === true;

  const loadPage = useCallback(async (targetPage: number, {opening = false, fresh = false} = {}) => {
    const id = ++requestId.current;
    if (targetPage === 1) pageCursors.current = [undefined];
    const cursor = pageCursors.current[targetPage - 1];
    const options = {...STORE_ORDERS_FIRST_PAGE, status, search, ...(from ? {from} : {}), ...(to ? {to} : {}), ...(cursor ? {cursor} : {})};
    const show = (result: Awaited<ReturnType<typeof storeWorkspaceClientService.getOrders>>) => {
      const pageOrders = result.orders.slice(0, STORE_ORDERS_PAGE_SIZE);
      const more = result.orders.length > STORE_ORDERS_PAGE_SIZE;
      if (more) pageCursors.current[targetPage] = pageOrders[pageOrders.length - 1].id;
      setHistoryOrders(pageOrders.map((order) => mapOrderData(order.id, order)));
      setStats(result.stats);
      setPage(targetPage);
      setHasNext(more);
      setError(null);
      hasLoadedOnce.current = true;
    };
    /* The orders from last time stay on the page while newer ones load. */
    const last = opening ? lastStorePage.orders(options) : null;
    if (last) {
      show(last);
      setLoading(false);
    }
    if (opening && !last) setLoading(true);
    else setRefreshing(true);
    try {
      let result;
      try {
        result = await storeWorkspaceClientService.getOrders(options, fresh);
      } catch (firstError) {
        if (!isTransientDeadline(firstError) || id !== requestId.current) throw firstError;
        await wait(750);
        if (id !== requestId.current) return;
        result = await storeWorkspaceClientService.getOrders(options, true);
      }
      if (id === requestId.current) show(result);
    } catch (loadError) {
      if (id !== requestId.current) return;
      console.error("Error loading store order history:", loadError);
      setHistoryOrders([]);
      setError("Failed to load store orders.");
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [from, search, status, to]);

  useEffect(() => {
    let unsubscribeOrders: (() => void) | null = null;
    if (workspaceLoading) return;
    if (!auth.currentUser) {
      hasLoadedOnce.current = false;
      queueMicrotask(() => {
        setIsAuthenticated(false);
        setError("You must sign in.");
        setLoading(false);
      });
      return;
    }
    if (!hasStore || !workspaceStoreId) {
      hasLoadedOnce.current = false;
      queueMicrotask(() => {
        setIsAuthenticated(true);
        setNeedsStoreSetup(true);
        setLoading(false);
      });
      return;
    }
    queueMicrotask(() => {
      setIsAuthenticated(true);
      setStoreId(workspaceStoreId);
      setNeedsStoreSetup(false);
    });
    queueMicrotask(() => void loadPage(1, {opening: !hasLoadedOnce.current}));
    const activeQuery = query(
          collection(db, "orders"),
          where("store.id", "==", workspaceStoreId),
          where("checkoutStatus", "==", "confirmed"),
          where("payment.status", "==", "paid"),
          where("status", "in", activeStatuses),
          orderBy("createdAt", "desc"),
          limit(50),
    );
    unsubscribeOrders = onSnapshot(activeQuery, (snapshot) => {
      setActiveOrders(snapshot.docs.map(mapFirestoreOrder));
    }, (listenerError) => console.error("Error listening to active store orders:", listenerError));
    return () => {
      unsubscribeOrders?.();
    };
  }, [hasStore, loadPage, workspaceLoading, workspaceStoreId]);

  const normalizedSearch = search.toLocaleLowerCase("en-US");
  const fromTime = from ? new Date(from).getTime() : null;
  const toTime = to ? new Date(to).getTime() : null;
  const visibleActiveOrders = activeOrders.filter((order) =>
    (status === "all" || order.status === status) &&
    (fromTime === null || (order.payment?.paidAt ?? order.createdAt).getTime() >= fromTime) &&
    (toTime === null || (order.payment?.paidAt ?? order.createdAt).getTime() <= toTime) &&
    (!normalizedSearch || [order.id, order.orderNumber, order.customer.name, order.customer.email]
      .join(" ").toLocaleLowerCase("en-US").includes(normalizedSearch)),
  );
  const orders = applyLiveOrders(historyOrders, visibleActiveOrders, page === 1);

  /* A new order shifts every page, so reload page 1 once when one arrives. */
  const newestArrivalId = page === 1 && orders.length > historyOrders.length ? orders[0].id : null;
  useEffect(() => {
    if (loading || refreshing || error || !newestArrivalId || reloadedForOrder.current === newestArrivalId) return;
    reloadedForOrder.current = newestArrivalId;
    queueMicrotask(() => void loadPage(1, {fresh: true}));
  }, [error, loadPage, loading, newestArrivalId, refreshing]);

  /** Every order matching the current filters, for export. */
  const loadAllOrders = useCallback(async (): Promise<{orders: Order[]; complete: boolean}> => {
    const all: Order[] = [];
    let cursor: string | null = null;
    for (let request = 0; request < MAX_EXPORT_REQUESTS; request += 1) {
      const result: Awaited<ReturnType<typeof storeWorkspaceClientService.getOrders>> = await storeWorkspaceClientService.getOrders({
        pageSize: EXPORT_PAGE_SIZE, status, search, ...(from ? {from} : {}), ...(to ? {to} : {}), ...(cursor ? {cursor} : {}),
      });
      all.push(...result.orders.map((order) => mapOrderData(order.id, order)));
      cursor = result.nextCursor;
      if (!cursor) return {orders: all, complete: true};
    }
    return {orders: all, complete: false};
  }, [from, search, status, to]);

  return {
    orders,
    stats,
    storeId,
    loading,
    refreshing,
    error,
    isAuthenticated,
    needsStoreSetup,
    page,
    hasNext,
    goToNextPage: () => {
      if (hasNext && !refreshing) void loadPage(page + 1);
    },
    goToPreviousPage: () => {
      if (page > 1 && !refreshing) void loadPage(page - 1);
    },
    loadAllOrders,
    refreshOrders: () => loadPage(page, {fresh: true}),
  };
}
