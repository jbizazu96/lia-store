"use client";

import {useEffect} from "react";
import {useRouter} from "next/navigation";
import {BrandedLoader} from "@/components/ui/BrandedLoader";
import {useCart} from "@/context/CartContext";

/** The cart opens at the side of a page. This address shows it beside its store, or Home when it is empty. */
export default function CartPage() {
  const router = useRouter();
  const {items, isLoading} = useCart();
  const storeId = items[0]?.storeId;

  useEffect(() => {
    if (!isLoading) router.replace(`${storeId ? `/store/${storeId}` : "/home"}?cart=open`);
  }, [isLoading, router, storeId]);

  return <BrandedLoader message="Loading cart" />;
}
