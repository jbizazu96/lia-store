"use client";

import Image from "next/image";
import Link from "next/link";
import {ChevronRight, RotateCcw, ShoppingBasket} from "lucide-react";
import {Problem} from "@/components/customer/orders/HelpDialog";
import {OrderStops} from "@/components/customer/orders/OrderRoad";
import {useOrderAgain} from "@/hooks/useOrderAgain";
import type {Order} from "@/types/order";
import {formatDateTime, orderStatusLabel, orderStatusText, scheduledTime} from "../../../../shared/order/customerOrder";

const PICTURES = 3;
/* The whole card opens the order. A button in it stays above this. */
const wholeCard = "outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-orange-600";

const summary = ({items, pricing, fulfillmentType}: Order) => {
  const count = items.reduce((sum, {quantity}) => sum + quantity, 0);
  return `${fulfillmentType === "pickup" ? "Pickup" : "Delivery"} · ${count} ${count === 1 ? "item" : "items"} · $${pricing.total.toFixed(2)}`;
};
const nameOf = ({store}: Order) => store.name.trim() || "Store";

/** An order under way, with its road. */
export function ActiveOrder({order}: {order: Order}) {
  const planned = scheduledTime(order);
  return (
    <li className="relative overflow-hidden rounded-3xl bg-[#fff7ef] pb-6 transition hover:bg-[#fff2e5]">
      <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-7 sm:pt-6">
        <div className="min-w-0">
          <p className="break-words text-sm text-slate-700">{nameOf(order)}</p>
          <h3 className="mt-0.5 text-2xl font-bold tracking-tight"><Link href={`/orders/${order.id}`} className={wholeCard}>{orderStatusLabel(order.status, order.fulfillmentType)}</Link></h3>
          <p className="mt-1 text-[15px] leading-6 text-slate-700">{orderStatusText(order)}</p>
          {planned && <p className="text-[15px] leading-6"><b className="font-semibold">Planned for</b> {planned}</p>}
          <p className="mt-1 text-sm text-slate-600">{summary(order)}</p>
        </div>
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white"><ChevronRight className="h-5 w-5" /></span>
      </div>
      <OrderStops order={order} />
    </li>
  );
}

/** An order that ended, to look at or to order again. */
export function PastOrder({order}: {order: Order}) {
  const again = useOrderAgain(order.id);
  const cancelled = order.status === "cancelled";
  const pictures = order.items.filter(({imageUrl}) => imageUrl).slice(0, PICTURES);
  const more = order.items.length - pictures.length;
  return (
    <li className="relative rounded-2xl border border-slate-200 p-4 transition hover:bg-stone-50 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4 sm:flex-nowrap">
        <div className="min-w-0 basis-full sm:flex-1">
          <h3 className="break-words text-lg font-bold leading-6 tracking-tight"><Link href={`/orders/${order.id}`} className={wholeCard}>{nameOf(order)}<span className="sr-only">, {formatDateTime(order.createdAt)}</span></Link></h3>
          <p className="mt-1 text-[15px] leading-6"><span className={`font-semibold ${cancelled ? "text-red-700" : "text-emerald-700"}`}>{orderStatusLabel(order.status, order.fulfillmentType)}</span><span className="text-slate-600"> · {formatDateTime(order.createdAt)}</span></p>
          <p className="text-[15px] leading-6 text-slate-600">{summary(order)}</p>
        </div>
        <div aria-hidden="true" className="flex flex-1 items-center gap-2 sm:flex-none">
          {pictures.map((item) => <span key={item.lineId || item.id} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-stone-100"><Image src={item.imageUrl ?? ""} alt="" fill sizes="56px" className="object-contain p-1 mix-blend-multiply" /></span>)}
          {pictures.length === 0 && <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-stone-100 text-slate-400"><ShoppingBasket className="h-6 w-6" /></span>}
          {pictures.length > 0 && more > 0 && <span className="text-sm font-semibold text-slate-600">+{more}</span>}
        </div>
        {cancelled ? <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
          : <button type="button" disabled={again.working} onClick={() => void again.start()} className="relative z-10 flex h-11 shrink-0 items-center gap-2 rounded-full bg-stone-200/70 px-4 text-sm font-semibold outline-none transition hover:bg-stone-200 focus-visible:ring-2 focus-visible:ring-orange-600 disabled:opacity-50"><RotateCcw className="h-4 w-4" aria-hidden="true" />{again.working ? "Filling…" : "Order again"}</button>}
      </div>
      {again.problem && <Problem>{again.problem}</Problem>}
    </li>
  );
}
