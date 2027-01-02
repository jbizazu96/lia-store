"use client";

import {use, useEffect, useState} from "react";
import {useRouter} from "next/navigation";
import {CustomerPageState} from "@/components/customer/ui/CustomerPageState";
import {BrandedLoader} from "@/components/ui/BrandedLoader";
import {productService} from "@/services/product/productService";

/** A link to a product, such as in a message. It opens over the page of its store. */
export default function ProductPage({params}: {params: Promise<{productId: string}>}) {
  const {productId} = use(params);
  const router = useRouter();
  const [problem, setProblem] = useState<"" | "gone" | "failed">("");

  useEffect(() => {
    let active = true;
    productService.getProduct(productId)
      .then((product) => {
        if (!active) return;
        if (product) router.replace(`/store/${product.storeId}?product=${encodeURIComponent(productId)}`);
        else setProblem("gone");
      })
      .catch((error) => {
        console.error("Unable to load a product:", error);
        if (active) setProblem("failed");
      });
    return () => { active = false; };
  }, [productId, router]);

  if (!problem) return <BrandedLoader message="Loading product" />;
  return <CustomerPageState kind="error" title={problem === "gone" ? "Not available anymore" : "This didn't load"} description={problem === "gone" ? "The store doesn't have this product right now." : "Check your internet, then open the link again."} action={{label: "See the stores", href: "/home"}} />;
}
