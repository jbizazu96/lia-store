"use client";

import {useState} from "react";
import Image from "next/image";
import {ShoppingBasket} from "lucide-react";
import {CartLineChoices} from "@/components/customer/cart/CartLineChoices";
import {linkButton} from "@/components/checkout/CheckoutBox";
import {orderLineTotal} from "@/services/product/lineTotal";
import type {Order, OrderItem} from "@/types/order";
import {formatProductName} from "@/utils/productDisplay";

const AT_FIRST = 6;
const money = (dollars: number) => `$${dollars.toFixed(2)}`;

function Line({item}: {item: OrderItem}) {
  return (
    <li className="flex gap-4 py-4">
      <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-stone-50">
        {item.imageUrl ? <Image src={item.imageUrl} alt="" fill sizes="64px" className="object-contain p-1 mix-blend-multiply" /> : <ShoppingBasket className="absolute inset-0 m-auto h-6 w-6 text-slate-300" aria-hidden="true" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="break-words text-[15px] font-semibold leading-5">{formatProductName(item.name)}{Boolean(item.size?.value) && <span className="font-normal text-slate-600"> · {item.size?.value} {item.size?.unit}</span>}</p>
        <CartLineChoices choices={item.choices} specialInstructions={item.specialInstructions} className="mt-1" />
        <p className="mt-1 text-sm text-slate-600">{item.quantity} × {money(item.price)}{Boolean(item.freeQuantity) && ` · ${item.freeQuantity} free`}</p>
      </div>
      <p className="text-[15px] font-semibold tabular-nums">{money(orderLineTotal(item))}</p>
    </li>
  );
}

/** What was ordered. */
export function OrderItems({order}: {order: Order}) {
  const {items} = order;
  const [all, setAll] = useState(false);
  const count = items.reduce((sum, {quantity}) => sum + quantity, 0);
  return (
    <section aria-labelledby="order-items" className="rounded-2xl border border-slate-200 p-5 sm:p-6">
      <h2 id="order-items" className="text-lg font-bold tracking-tight sm:text-xl">What you ordered <span className="font-normal text-slate-600">({count} {count === 1 ? "item" : "items"})</span></h2>
      <ul className="-mb-4 mt-1 divide-y divide-slate-200/70">{(all ? items : items.slice(0, AT_FIRST)).map((item) => <Line key={item.lineId || item.id} item={item} />)}</ul>
      {items.length > AT_FIRST && <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className={`mt-5 text-[15px] ${linkButton}`}>{all ? "Show fewer" : `Show all ${items.length} products`}</button>}
    </section>
  );
}

/** What was paid. */
export function OrderTotal({order: {pricing, fulfillmentType}}: {order: Order}) {
  const pickup = fulfillmentType === "pickup";
  return (
    <section aria-labelledby="order-total" className="rounded-2xl border border-slate-200 p-5 sm:p-6">
      <h2 id="order-total" className="text-lg font-bold tracking-tight sm:text-xl">Payment</h2>
      <dl className="mt-4 space-y-2.5 text-[15px] [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&_dd]:tabular-nums">
        <div><dt>Items</dt><dd>{money(pricing.subtotal)}</dd></div>
        {pickup ? <div><dt>Pickup</dt><dd>Free</dd></div> : (
          <div><dt>{pricing.waivedDeliveryFee ? "Delivery fee, first order" : "Delivery fee"}</dt><dd>{Boolean(pricing.waivedDeliveryFee) && <s className="mr-1.5 text-slate-500">{money(pricing.waivedDeliveryFee ?? 0)}</s>}{pricing.deliveryFee ? money(pricing.deliveryFee) : "Free"}</dd></div>
        )}
        <div><dt>Service fee</dt><dd>{money(pricing.serviceFee)}</dd></div>
        <div><dt>Tax</dt><dd>{money(pricing.tax)}</dd></div>
        {pricing.tip > 0 && <div><dt>Driver tip</dt><dd>{money(pricing.tip)}</dd></div>}
        <div className="border-t border-slate-200 pt-4 text-xl font-bold tracking-tight"><dt>Total</dt><dd>{money(pricing.total)}</dd></div>
      </dl>
    </section>
  );
}
