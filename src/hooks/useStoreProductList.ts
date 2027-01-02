"use client";

import {useEffect, useState} from "react";
import {productService} from "@/services/product/productService";
import type {Product} from "@/types/product";

export interface StoreProductFilter {
  /* The category's id and its name, which older products have instead. */
  categoryValues?: string[];
  onSale?: boolean;
  searchTerm?: string;
}

type Cursor = {name: string; id: string} | null;
const PAGE = 40;

/** A store's products of one kind, page by page. Without a filter it asks for nothing. */
export function useStoreProductList(storeId: string, filter: StoreProductFilter | null) {
  const wanted = filter && JSON.stringify(filter);
  const key = wanted && `${storeId}:${wanted}`;
  const [found, setFound] = useState<{key: string; products: Product[]; next: Cursor} | null>(null);
  const [failed, setFailed] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!wanted || !key) return;
    let active = true;
    productService.getStoreProductsPage(storeId, {...JSON.parse(wanted) as StoreProductFilter, pageSize: PAGE})
      .then(({products, hasMore, nextCursor}) => {
        if (!active) return;
        setFound({key, products, next: hasMore ? nextCursor : null});
        setFailed("");
      })
      .catch((error) => {
        console.error("Unable to load the store's products:", error);
        if (active) setFailed(key);
      });
    return () => {
      active = false;
    };
  }, [storeId, wanted, key, tries]);

  const current = found?.key === key ? found : null;
  const loadMore = async () => {
    if (!wanted || !current?.next || loadingMore) return;
    setLoadingMore(true);
    try {
      const {products, hasMore, nextCursor} = await productService.getStoreProductsPage(storeId, {...JSON.parse(wanted) as StoreProductFilter, pageSize: PAGE, cursor: current.next});
      setFound((last) => last?.key === current.key ? {...last, products: [...last.products, ...products], next: hasMore ? nextCursor : null} : last);
    } catch (error) {
      console.error("Unable to load more products:", error);
    } finally {
      setLoadingMore(false);
    }
  };

  return {
    products: current?.products ?? null,
    failed: Boolean(key) && failed === key,
    retry: () => {
      setFailed("");
      setTries((count) => count + 1);
    },
    hasMore: Boolean(current?.next),
    loadingMore,
    loadMore,
  };
}
