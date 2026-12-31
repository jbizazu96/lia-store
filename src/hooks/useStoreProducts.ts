"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import {auth} from "@/lib/firebase";
import {useStoreWorkspace} from "@/context/StoreWorkspaceContext";
import {productService} from "@/services/product/productService";
import {lastStoreData, loadStoreData} from "@/services/store/storeData";
import type {Product} from "@/types/product";

export interface StoreProductCategoryRow {
  id: string;
  name: string;
  count: number;
  products: Product[];
}

export interface StoreProductStats {
  totalProducts: number;
  activeProducts: number;
  featuredProducts: number;
  totalStock: number;
  totalValue: number;
  outOfStockProducts: number;
  imageIssueProducts: number;
}

export type ProductStatusFilter = "all" | "active" | "inactive" | "out_of_stock" | "low_stock" | "image_issues";
export type ProductSort = "name" | "stock_asc" | "stock_desc" | "price_asc" | "price_desc" | "updated_desc";

/* Fills whole rows in the 2, 4 and 5 column grids. */
export const STORE_PRODUCTS_PAGE_SIZE = 20;
const EXPORT_PAGE_SIZE = 50;
const MAX_EXPORT_REQUESTS = 100;

interface UseStoreProductsOptions {
  mode?: "overview" | "page";
  category?: string;
  status?: ProductStatusFilter;
  search?: string;
  sort?: ProductSort;
}

type StoreProductsView = NonNullable<Parameters<typeof productService.getOwnedStoreProducts>[0]>;
type StoreProductsAnswer = Awaited<ReturnType<typeof productService.getOwnedStoreProducts>>;

/* What the page asks for when it opens. */
export const STORE_PRODUCTS_OVERVIEW: StoreProductsView = {mode: "overview", category: "all", status: "all", search: "", pageSize: STORE_PRODUCTS_PAGE_SIZE, sort: "name"};

const viewKey = (view: StoreProductsView) => `products:${JSON.stringify(view)}`;

export function loadStoreProducts(view: StoreProductsView, fresh = false): Promise<StoreProductsAnswer> {
  return loadStoreData(viewKey(view), () => productService.getOwnedStoreProducts(view), fresh);
}

const emptyStats: StoreProductStats = {
  totalProducts: 0,
  activeProducts: 0,
  featuredProducts: 0,
  totalStock: 0,
  totalValue: 0,
  outOfStockProducts: 0,
  imageIssueProducts: 0,
};

export function useStoreProducts(options: UseStoreProductsOptions = {}) {
  const {entry, loading: workspaceLoading} = useStoreWorkspace();
  const mode = options.mode ?? "overview";
  const category = options.category ?? "all";
  const status = options.status ?? "all";
  const search = options.search?.trim() ?? "";
  const sort = options.sort ?? "name";
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<StoreProductCategoryRow[]>([]);
  const [stats, setStats] = useState<StoreProductStats>(emptyStats);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  /* pageCursors[n] is the last product before page n + 1. */
  const pageCursors = useRef<Array<string | undefined>>([undefined]);
  const [filteredCount, setFilteredCount] = useState(0);
  const [filteredStats, setFilteredStats] = useState({active: 0, outOfStock: 0, imageIssues: 0});
  const [loading, setLoading] = useState(true);
  const [changingPage, setChangingPage] = useState(false);
  const [pageError, setPageError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [needsStoreSetup, setNeedsStoreSetup] = useState(false);
  /* Which view the current results belong to; differs while a new one loads. */
  const queryKey = [mode, category, status, search, sort].join("|");
  const [settledKey, setSettledKey] = useState(queryKey);
  const loadedKey = useRef("");
  const requestId = useRef(0);
  /* The page on screen, for refreshes that run outside a render. */
  const shownPage = useRef(1);
  const hasLoadedOnce = useRef(false);
  const lastVisibleRefreshAt = useRef(0);

  const load = useCallback(async (requestedPage: number, opening = true) => {
    const currentRequest = ++requestId.current;
    /* Another search, filter or sort starts again at page 1. */
    const sameView = loadedKey.current === queryKey;
    let targetPage = sameView ? requestedPage : 1;
    if (targetPage === 1) pageCursors.current = [undefined];
    const viewOf = (pageNumber: number): StoreProductsView => {
      const cursor = pageCursors.current[pageNumber - 1];
      return {...STORE_PRODUCTS_OVERVIEW, mode, category, status, search, sort, ...(cursor ? {cursor} : {})};
    };
    const show = (inventory: StoreProductsAnswer) => {
      setStoreId(inventory.storeId);
      setProducts(inventory.products);
      setCategories(inventory.categories);
      setStats(inventory.stats);
      setFilteredCount(inventory.filteredCount);
      setFilteredStats(inventory.filteredStats);
      pageCursors.current[targetPage] = inventory.nextCursor ?? undefined;
      setPage(targetPage);
      shownPage.current = targetPage;
      setHasNext(inventory.nextCursor !== null && targetPage * STORE_PRODUCTS_PAGE_SIZE < inventory.filteredCount);
      setNeedsStoreSetup(false);
      loadedKey.current = queryKey;
      hasLoadedOnce.current = true;
    };
    /* The products from last time stay on the page while newer ones load. */
    const last = opening ? lastStoreData<StoreProductsAnswer>(viewKey(viewOf(targetPage))) : null;
    if (last) {
      show(last);
      setSettledKey(queryKey);
      setLoading(false);
    }
    const showLoading = opening && !last;
    if (showLoading) setLoading(true);
    setPageError(false);
    try {
      setError(null);
      const fetchPage = (pageNumber: number) => loadStoreProducts(viewOf(pageNumber), !opening);
      let inventory = await fetchPage(targetPage);
      /* Deleting the last product on a page leaves it empty, so step back. */
      while (inventory.products.length === 0 && targetPage > 1 && currentRequest === requestId.current) {
        targetPage -= 1;
        inventory = await fetchPage(targetPage);
      }
      if (currentRequest === requestId.current) show(inventory);
    } catch (loadError) {
      if (currentRequest !== requestId.current) return;
      console.error("Error loading store products:", loadError);
      // Background synchronization must never replace a usable inventory with
      // an empty/error screen because of a temporary network failure.
      if (showLoading || !sameView) {
        setProducts([]);
        setCategories([]);
        setError("Failed to load products.");
      } else setPageError(requestedPage !== shownPage.current);
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        setChangingPage(false);
        setSettledKey(queryKey);
      }
    }
  }, [category, mode, queryKey, search, sort, status]);

  useEffect(() => {
    if (workspaceLoading) return;
    if (!auth.currentUser) {
      requestId.current += 1;
      hasLoadedOnce.current = false;
      queueMicrotask(() => {
        setProducts([]); setCategories([]); setStoreId(null); setIsAuthenticated(false);
        setError("You must sign in."); setLoading(false);
      });
      return;
    }
    if (!entry?.hasStore || !entry.store) {
      hasLoadedOnce.current = false;
      queueMicrotask(() => {setNeedsStoreSetup(true); setLoading(false);});
      return;
    }
    queueMicrotask(() => {
      setIsAuthenticated(true);
      void load(1, !hasLoadedOnce.current);
    });
  }, [entry, load, workspaceLoading]);

  useEffect(() => {
    const refreshVisibleInventory = () => {
      if (document.visibilityState !== "visible" || !auth.currentUser) return;
      const now = Date.now();
      if (now - lastVisibleRefreshAt.current < 30_000) return;
      lastVisibleRefreshAt.current = now;
      void load(shownPage.current, false);
    };
    document.addEventListener("visibilitychange", refreshVisibleInventory);
    window.addEventListener("lia:store-inventory-changed", refreshVisibleInventory);
    return () => {
      document.removeEventListener("visibilitychange", refreshVisibleInventory);
      window.removeEventListener("lia:store-inventory-changed", refreshVisibleInventory);
    };
  }, [load]);

  const refreshProducts = useCallback(() => load(shownPage.current, false), [load]);
  const goToPage = (targetPage: number) => {
    if (changingPage || targetPage < 1 || (targetPage > page && !hasNext)) return;
    setChangingPage(true);
    void load(targetPage, false);
  };

  /** Every product matching the current view, for export. */
  const loadAllProducts = useCallback(async (): Promise<{products: Product[]; complete: boolean}> => {
    const all: Product[] = [];
    let cursor: string | null = null;
    for (let request = 0; request < MAX_EXPORT_REQUESTS; request += 1) {
      const result: Awaited<ReturnType<typeof productService.getOwnedStoreProducts>> = await productService.getOwnedStoreProducts({
        mode: "page", category, status, search, sort, pageSize: EXPORT_PAGE_SIZE, ...(cursor ? {cursor} : {}),
      });
      all.push(...result.products);
      cursor = result.nextCursor;
      if (!cursor) return {products: all, complete: true};
    }
    return {products: all, complete: false};
  }, [category, search, sort, status]);

  return {
    products,
    categories,
    stats,
    filteredCount,
    filteredStats,
    storeId,
    loading,
    page,
    hasNext,
    changingPage,
    pageError,
    switching: settledKey !== queryKey,
    error,
    isAuthenticated,
    needsStoreSetup,
    goToPage,
    loadAllProducts,
    refreshProducts,
  };
}
