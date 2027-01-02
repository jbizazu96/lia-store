"use client";

import {createContext, useContext, type ComponentProps} from "react";
import Link from "next/link";
import type {Product} from "@/types/product";

/* What a page does when one of its products is pressed. */
export const OpenProduct = createContext<((product: Product) => void) | null>(null);

/** A link to a product. Where the page can, it opens over the page; in a new tab it is a page of its own. */
export function ProductLink({product, ...link}: {product: Product} & Omit<ComponentProps<typeof Link>, "href" | "onClick">) {
  const open = useContext(OpenProduct);
  return (
    <Link
      {...link}
      href={`/product/${product.id}`}
      onClick={(event) => {
        if (!open || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(product);
      }}
    />
  );
}
