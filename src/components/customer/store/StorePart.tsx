"use client";

import {useState, type ComponentProps} from "react";
import dynamic from "next/dynamic";
import {AnimatePresence} from "framer-motion";
import {ProductDialog} from "@/components/customer/product/ProductDialog";
import {StoreProducts} from "@/components/customer/store/StoreProducts";
import {Row} from "@/components/customer/ui/Row";
import {useCart} from "@/context/CartContext";
import type {useOpenedProduct} from "@/hooks/useOpenedProduct";
import {useStoreCart} from "@/hooks/useStoreCart";
import type {CustomerStoreCatalog} from "@/hooks/useStoreCatalogs";
import {formatDistance} from "@/services/delivery/distance";
import type {Product} from "@/types/product";

const FarStoreDialog = dynamic(
  () => import("@/components/customer/store/FarStoreDialog").then((module) => module.FarStoreDialog),
  {ssr: false},
);

interface StorePartProps {
  catalog: CustomerStoreCatalog;
  /* A store that can't deliver here says so before anything goes in the cart. */
  far?: boolean;
  mayPickUp?: boolean;
}

function useCartWithWarning({catalog: {store}, far = false, mayPickUp = false}: StorePartProps) {
  const {fulfillmentType, setFulfillmentType} = useCart();
  const [warns, setWarns] = useState(false);
  const cart = useStoreCart(store, () => {
    if (!far || (mayPickUp && fulfillmentType === "pickup")) return true;
    setWarns(true);
    return false;
  });
  const warning = (
    <AnimatePresence>
      {warns && (
        <FarStoreDialog
          store={store}
          distance={store.distance}
          mayPickUp={mayPickUp}
          onPickUp={() => {
            setFulfillmentType("pickup");
            setWarns(false);
          }}
          onClose={() => setWarns(false)}
        />
      )}
    </AnimatePresence>
  );
  return {cart, warning};
}

interface StoreRowProps extends StorePartProps, Pick<ComponentProps<typeof Row>, "heading"> {
  title: string;
  href: string;
  products: Product[];
}

/** Some of a store's products side by side. One that is too far says so, unless it has a heading of its own. */
export function StoreRow({title, href, products, heading, ...part}: StoreRowProps) {
  const {cart, warning} = useCartWithWarning(part);
  const {catalog: {store}, far, mayPickUp} = part;
  if (products.length === 0) return null;
  return (
    <>
      <Row title={title} note={far ? `${formatDistance(store.distance)} • ${mayPickUp ? "Pickup only" : "Too far to deliver to you"}` : undefined} heading={heading} href={href}><StoreProducts products={products} cart={cart} inRow /></Row>
      {warning}
    </>
  );
}

/** A product of one of several stores, over the page. */
export function OpenedProduct({opened: {id, known, close}, ...part}: StorePartProps & {opened: ReturnType<typeof useOpenedProduct>}) {
  const {cart, warning} = useCartWithWarning(part);
  return (
    <>
      <ProductDialog productId={id} known={known} catalog={part.catalog} cart={cart} showsStore onClose={close} />
      {warning}
    </>
  );
}
