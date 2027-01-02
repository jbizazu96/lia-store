"use client";

import {useState, type ReactNode} from "react";
import Image from "next/image";
import Link from "next/link";
import {ChevronDown, ChevronRight, Plus, ShoppingCart} from "lucide-react";
import {CartLine} from "@/components/customer/cart/CartCard";
import {FeeInfo} from "@/components/customer/cart/FeeInfo";
import {cartLineKey, type CartItem} from "@/types/cart";
import type {FulfillmentType} from "@/types/fulfillment";

/* In cents. */
export interface CheckoutPrices {
  items: number;
  /* Null until it is known. */
  delivery: number | null;
  /* Before free delivery. */
  usualDelivery: number;
  service: number | null;
  tax: number | "loading" | null;
  tip: number;
  total: number;
}

interface CheckoutSideProps {
  store: {id: string; name: string; logo: string};
  items: CartItem[];
  way: FulfillmentType;
  prices: CheckoutPrices;
  /* Nothing can be changed while a payment is on its way. */
  locked: boolean;
  /* The button, for computers. Phones have it floating below. */
  button: ReactNode;
  tip: ReactNode;
  onQuantity: (key: string, quantity: number) => void;
}

export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

/** The store, its items and the total, beside the steps of checkout. */
export function CheckoutSide({store, items, way, prices, locked, button, tip, onQuantity}: CheckoutSideProps) {
  const [open, setOpen] = useState(false);
  const count = items.reduce((sum, {quantity}) => sum + quantity, 0);
  const free = prices.delivery === 0 && prices.usualDelivery > 0;
  return (
    <>
      <Link href={`/store/${store.id}`} className="group flex items-center gap-3.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-orange-600">
        <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white text-xl font-bold">{store.logo ? <Image src={store.logo} alt="" fill sizes="56px" className="object-cover" /> : store.name.charAt(0).toUpperCase()}</span>
        <span className="min-w-0"><span className="block text-sm text-slate-600">Your cart from</span><span className="flex items-center gap-1 text-lg font-bold tracking-tight group-hover:underline"><span className="truncate">{store.name}</span><ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" /></span></span>
      </Link>
      <div className="mt-5 max-lg:hidden">{button}</div>

      <div inert={locked} className="mt-3">
        <h3>
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 rounded-lg py-4 text-left text-[15px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-orange-600">
            <ShoppingCart className="h-5 w-5 shrink-0" aria-hidden="true" /><span className="flex-1">Order summary ({count} {count === 1 ? "item" : "items"})</span><ChevronDown className={`h-5 w-5 shrink-0 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
        </h3>
        {open && (
          <div className="pb-4">
            <ul className="divide-y divide-slate-100">{items.map((item) => <CartLine key={cartLineKey(item)} item={item} onQuantity={onQuantity} />)}</ul>
            <Link href={`/store/${store.id}`} className="mt-2 inline-flex h-10 items-center gap-2 rounded-full bg-stone-200/70 px-4 text-sm font-semibold outline-none transition hover:bg-stone-200 focus-visible:ring-2 focus-visible:ring-orange-600"><Plus className="h-4 w-4" aria-hidden="true" />Add more items</Link>
          </div>
        )}
      </div>

      <dl className="space-y-2.5 border-t border-slate-200 py-5 text-[15px] [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&_dd]:tabular-nums">
        <div><dt>Items</dt><dd>{money(prices.items)}</dd></div>
        {way === "pickup"
          ? <div><dt>Pickup</dt><dd>Free</dd></div>
          : <div><dt><FeeInfo type="delivery" label="Delivery fee" className="" /></dt><dd>{prices.delivery === null ? "–" : free ? <><s className="mr-1.5 text-slate-500">{money(prices.usualDelivery)}</s>Free</> : money(prices.delivery)}</dd></div>}
        <div><dt><FeeInfo type="service" label="Service fee" className="" /></dt><dd>{prices.service === null ? "–" : money(prices.service)}</dd></div>
        <div><dt><FeeInfo type="tax" label="Estimated tax" amount={typeof prices.tax === "number" ? money(prices.tax) : undefined} className="" /></dt><dd className={typeof prices.tax === "number" ? "" : "text-slate-600"}>{typeof prices.tax === "number" ? money(prices.tax) : prices.tax === "loading" ? "Calculating…" : "Added at payment"}</dd></div>
      </dl>
      {way === "delivery" && <div inert={locked}>{tip}</div>}
      <div className="flex justify-between gap-4 border-t border-slate-200 pt-5 text-xl font-bold tracking-tight"><p>{typeof prices.tax === "number" ? "Total" : "Total before tax"}</p><p aria-live="polite" className="tabular-nums">{money(prices.total)}</p></div>
    </>
  );
}
