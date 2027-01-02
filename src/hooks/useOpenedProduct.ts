"use client";

import {useEffect, useRef, useState} from "react";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import type {Product} from "@/types/product";

/** The product shown in a pop-up over this page. It is in the address, so Back closes it and the link can be shared. */
export function useOpenedProduct() {
  const pathname = usePathname();
  const id = useSearchParams().get("product") ?? "";
  /* What the page already knew of it, to show at once. */
  const [last, setLast] = useState<Product | null>(null);
  const opened = useRef(false);

  const address = (next: string) => {
    const query = new URLSearchParams(window.location.search);
    query.delete("product");
    if (next) query.set("product", next);
    return `${pathname}${query.size ? `?${query}` : ""}`;
  };
  return {
    id,
    known: last?.id === id ? last : null,
    open: (product: Product) => {
      setLast(product);
      /* From one product to another, closing still goes back to the page. */
      if (id) return window.history.replaceState(null, "", address(product.id));
      opened.current = true;
      window.history.pushState(null, "", address(product.id));
    },
    close: () => {
      if (!opened.current) return window.history.replaceState(null, "", address(""));
      opened.current = false;
      window.history.back();
    },
  };
}

/** For a page with products of several stores. A link to one that it doesn't know opens at its store. */
export function useProductOverPage() {
  const router = useRouter();
  const opened = useOpenedProduct();
  const unknownId = opened.id && !opened.known ? opened.id : "";
  useEffect(() => {
    if (unknownId) router.replace(`/product/${encodeURIComponent(unknownId)}`);
  }, [router, unknownId]);
  return opened;
}
