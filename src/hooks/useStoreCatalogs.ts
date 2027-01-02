"use client";

import {useEffect, useMemo, useState} from "react";
import {productService} from "@/services/product/productService";
import type {CustomerStore} from "@/types/view-models/customerStore";
import type {StoreCatalog} from "../../shared/store/storeCatalog";

/* Each one is a call to the server, so only the first stores. The app does the same. */
const MOST_STORES = 6;

export type CustomerStoreCatalog = StoreCatalog<CustomerStore>;

/** What the first of these stores sell: a few products of each category, and what is on sale. */
export function useStoreCatalogs(stores: CustomerStore[]): CustomerStoreCatalog[] {
  const [previews, setPreviews] = useState<Record<string, Omit<StoreCatalog, "store">>>({});
  const first = useMemo(() => stores.slice(0, MOST_STORES), [stores]);
  const ids = first.map(({id}) => id).join(",");

  useEffect(() => {
    let active = true;
    ids.split(",").filter(Boolean).forEach((id) => {
      productService.getStorePreview(id)
        .then((preview) => {
          if (active) setPreviews((current) => ({...current, [id]: preview}));
        })
        .catch((error) => console.error("Unable to load a store's products:", error));
    });
    return () => {
      active = false;
    };
  }, [ids]);

  return useMemo(() => first.flatMap((store) => previews[store.id] ? [{store, ...previews[store.id]}] : []), [first, previews]);
}
