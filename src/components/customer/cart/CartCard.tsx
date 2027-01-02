"use client";

import {useState} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {AnimatePresence} from "framer-motion";
import {Check, Info, ShoppingBasket} from "lucide-react";
import {CartLineChoices} from "@/components/customer/cart/CartLineChoices";
import type {FeeInfoType} from "@/components/customer/cart/FeeInfoSheet";
import {Stepper} from "@/components/customer/ui/ProductTile";
import {useCart} from "@/context/CartContext";
import {useCustomerAddress} from "@/context/CustomerAddressContext";
import {useCartCheckout} from "@/hooks/useCartCheckout";
import {nextIsFree} from "@/services/product/lineTotal";
import {cartLineKey, type CartItem} from "@/types/cart";
import type {FulfillmentType} from "@/types/fulfillment";
import {formatProductName} from "@/utils/productDisplay";
import {lineTotalCents, usualLineTotalCents} from "../../../../shared/product/lineTotal";

const FeeInfoSheet = dynamic(
  () => import("@/components/customer/cart/FeeInfoSheet").then((module) => module.FeeInfoSheet),
  {ssr: false},
);

const money = (dollars: number) => `$${dollars.toFixed(2)}`;

interface WaysProps {
  chosen: FulfillmentType;
  onChoose: (way: FulfillmentType) => void;
  mayDeliver: boolean;
  mayPickUp: boolean;
  className?: string;
}

/** Delivery or pickup. */
export function FulfillmentSwitch({chosen, onChoose, mayDeliver, mayPickUp, className = ""}: WaysProps) {
  return (
    <div role="group" aria-label="How you want it" className={`grid grid-cols-2 rounded-full bg-stone-200/70 p-1 ${className}`}>
      {([["delivery", "Delivery", mayDeliver], ["pickup", "Pickup", mayPickUp]] as const).map(([way, label, possible]) => (
        <button key={way} type="button" aria-pressed={chosen === way} disabled={!possible} onClick={() => onChoose(way)} className={`h-9 rounded-full px-4 text-sm font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-orange-600 disabled:text-slate-400 ${chosen === way ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>{label}</button>
      ))}
    </div>
  );
}

function Line({item, onQuantity}: {item: CartItem; onQuantity: (key: string, quantity: number) => void}) {
  const name = formatProductName(item.name);
  const key = cartLineKey(item);
  const total = lineTotalCents(item);
  const usual = usualLineTotalCents(item);
  return (
    <li className="flex gap-3 py-3.5">
      <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-stone-50">
        {item.imageUrl ? <Image src={item.imageUrl} alt="" fill sizes="56px" className="object-contain p-1 mix-blend-multiply" /> : <ShoppingBasket className="absolute inset-0 m-auto h-6 w-6 text-slate-300" aria-hidden="true" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium leading-5 text-slate-900">{name}{Boolean(item.size?.value) && <span className="text-slate-500"> · {item.size?.value} {item.size?.unit}</span>}</p>
        <CartLineChoices choices={item.choices} specialInstructions={item.specialInstructions} className="mt-0.5" />
        {item.buyOneGetOne && <p className="mt-0.5 text-xs font-semibold text-orange-800">Buy 1, get 1 free{nextIsFree(item) ? ": add 1 more, it's free" : ""}</p>}
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <p className="min-w-0 text-sm"><b className="mr-1.5 font-semibold tabular-nums text-slate-900">{money(total / 100)}</b>{usual > total && <s className="text-xs text-slate-500">{money(usual / 100)}</s>}</p>
          <div className="shrink-0"><Stepper name={name} quantity={item.quantity} most={item.stock} onAdd={() => undefined} onChange={(next) => onQuantity(key, next)} /></div>
        </div>
      </div>
    </li>
  );
}

/** How far free delivery is, as LIA's road filling up. */
function FreeDelivery({missing, subtotal, done}: {missing: number; subtotal: number; done: boolean}) {
  if (!done && missing <= 0) return null;
  const share = done ? 100 : Math.max(4, (subtotal / (subtotal + missing)) * 100);
  return (
    <div className="rounded-2xl bg-stone-50 px-3.5 py-3">
      <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
        {done ? <><Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />You have free delivery</> : <span><b>{money(missing)}</b> more for free delivery</span>}
      </p>
      <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200"><div style={{width: `${share}%`}} className={`h-full rounded-full transition-[width] duration-500 ${done ? "bg-emerald-600" : "bg-orange-600"}`} /></div>
    </div>
  );
}

interface CartCardProps {
  /* The store on the page, which then has the delivery or pickup choice itself. */
  besideStoreId?: string;
  className?: string;
}

/** The whole cart: what is in it, what it costs, and the way to checkout. */
export function CartCard({besideStoreId, className = ""}: CartCardProps) {
  const {items, itemCount, updateQuantity, fulfillmentType, setFulfillmentType} = useCart();
  const {address, ready, change} = useCustomerAddress();
  const checkout = useCartCheckout();
  const [explained, setExplained] = useState<FeeInfoType | null>(null);
  const {guest, storeId, pricesReady, subtotal, hasFreeDelivery} = checkout;
  const beside = storeId === besideStoreId;
  const needsAddress = !guest && ready && !address;

  if (items.length === 0) {
    return (
      <section aria-label="Cart" className={`flex flex-col items-center justify-center rounded-3xl bg-white px-6 py-12 text-center ring-1 ring-slate-200 ${className}`}>
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-orange-700"><ShoppingBasket className="h-8 w-8" strokeWidth={1.8} aria-hidden="true" /></span>
        <h2 className="mt-4 text-lg font-bold text-slate-900">{checkout.loading ? "Opening your cart…" : "Your cart is empty"}</h2>
        {!checkout.loading && (besideStoreId
          ? <p className="mt-1 text-sm leading-6 text-slate-600">Press + on a product and it shows up here.</p>
          : <Link href="/home" className="mt-5 inline-flex h-11 items-center rounded-full bg-orange-700 px-6 text-sm font-semibold text-white transition hover:bg-orange-800">See the stores</Link>)}
      </section>
    );
  }

  /* On a phone the cart page has its button floating at the bottom. */
  const button = `h-12 rounded-full text-[15px] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2 ${besideStoreId ? "w-full" : "w-full max-md:fixed max-md:inset-x-4 max-md:bottom-[max(1rem,env(safe-area-inset-bottom))] max-md:z-40 max-md:h-14 max-md:w-auto max-md:shadow-xl max-md:shadow-slate-900/20"}`;
  const fee = (dollars: number) => pricesReady && !needsAddress ? money(dollars) : "–";
  const explain = (type: FeeInfoType, label: string) => (
    <button type="button" onClick={() => setExplained(type)} className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900">{label}<Info className="h-3.5 w-3.5" aria-hidden="true" /></button>
  );

  return (
    <section aria-label="Cart" className={`flex flex-col rounded-3xl bg-white ring-1 ring-slate-200 ${className}`}>
      <div className="space-y-3 px-5 pb-1 pt-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="min-w-0 truncate text-lg font-bold text-slate-900">{beside ? "Your cart" : <Link href={`/store/${storeId}`} className="hover:underline">{items[0].storeName}</Link>}</h2>
          <p className="shrink-0 text-sm text-slate-600">{itemCount} {itemCount === 1 ? "item" : "items"}</p>
        </div>
        {!beside && <FulfillmentSwitch chosen={fulfillmentType} onChoose={setFulfillmentType} mayDeliver={!checkout.pickupOnly} mayPickUp={checkout.mayPickUp} />}
        {checkout.pickupOnly && <p className="text-sm text-slate-600">This store can&apos;t deliver to your address. You can pick the order up.</p>}
        {!guest && pricesReady && !needsAddress && fulfillmentType === "delivery" && <FreeDelivery missing={checkout.amountUntilFreeDelivery} subtotal={subtotal} done={hasFreeDelivery} />}
      </div>

      <ul className="min-h-24 flex-1 divide-y divide-slate-100 overflow-y-auto px-5">{items.map((item) => <Line key={cartLineKey(item)} item={item} onQuantity={updateQuantity} />)}</ul>

      <div className="space-y-3 border-t border-slate-200 px-5 pb-5 pt-4">
        <dl className="space-y-1.5 text-sm text-slate-900 [&>div]:flex [&>div]:justify-between [&_dd]:tabular-nums">
          <div><dt className="text-slate-600">Items</dt><dd>{money(subtotal)}</dd></div>
          {!guest && <>
            {fulfillmentType === "delivery"
              ? <div><dt>{explain("delivery", "Delivery fee")}</dt><dd>{hasFreeDelivery && pricesReady && !needsAddress ? <><s className="mr-1.5 text-slate-500">{money(checkout.originalDeliveryFee)}</s>Free</> : fee(checkout.deliveryFee)}</dd></div>
              : <div><dt className="text-slate-600">Pickup</dt><dd>Free</dd></div>}
            <div><dt>{explain("service", "Service fee")}</dt><dd>{fee(checkout.serviceFee)}</dd></div>
          </>}
        </dl>
        {guest && <p className="text-sm leading-5 text-slate-600">Sign in to order. You see every fee and the total before you pay.</p>}
        {needsAddress
          ? <button type="button" onClick={change} className={`${button} bg-orange-700 text-white hover:bg-orange-800`}>Add your address</button>
          : <>
            {checkout.problem && <p role="status" className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm font-medium leading-5 text-amber-900">{checkout.problem}</p>}
            <button type="button" onClick={checkout.checkOut} disabled={Boolean(checkout.problem)} className={`${button} flex items-center justify-between bg-orange-700 px-5 text-white hover:bg-orange-800 disabled:bg-stone-200 disabled:text-slate-500`}>
              <span>{guest ? "Sign in to check out" : "Checkout"}</span>
              <span className="tabular-nums">{guest ? money(subtotal) : pricesReady ? money(checkout.total) : ""}</span>
            </button>
          </>}
        {!guest && <p className="text-center text-xs text-slate-500">{needsAddress ? "We need it for the fees and the time." : "Tax is added at checkout."}</p>}
      </div>
      <AnimatePresence>{explained && <FeeInfoSheet type={explained} estimatedTax={0} onClose={() => setExplained(null)} />}</AnimatePresence>
    </section>
  );
}
