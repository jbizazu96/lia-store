import Link from "next/link";
import {Check} from "lucide-react";
import {mainButton, quietButton} from "@/components/customer/ui/Dialog";
import type {FulfillmentType} from "@/types/fulfillment";

export interface PlacedOrder {
  id: string;
  number: string;
  /* In cents. */
  total: number;
  way: FulfillmentType;
  storeName: string;
}

/** The order is paid and with the store. */
export function OrderSuccess({order}: {order: PlacedOrder}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-white px-4 py-10 text-slate-900">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><Check className="h-10 w-10" strokeWidth={2.5} aria-hidden="true" /></span>
        <h1 className="mt-6 text-balance text-3xl font-bold tracking-tight">{order.storeName} has your order</h1>
        <p className="mt-3 text-pretty text-[15px] leading-6 text-slate-600">{order.way === "pickup" ? "We tell you when it is ready. Your pickup code is on the order page." : "Follow it on the order page, from the store to your door."}</p>
        <dl className="mt-7 divide-y divide-slate-200 rounded-2xl border border-slate-200 px-5 text-[15px] [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&>div]:py-4 [&_dd]:font-semibold [&_dd]:tabular-nums">
          <div><dt className="text-slate-600">Order</dt><dd>{order.number}</dd></div>
          <div><dt className="text-slate-600">Paid</dt><dd>${(order.total / 100).toFixed(2)}</dd></div>
        </dl>
        <div className="mt-7 grid gap-3">
          <Link href={`/orders/${order.id}`} className={mainButton}>See your order</Link>
          <Link href="/home" className={quietButton}>Back to the stores</Link>
        </div>
      </div>
    </main>
  );
}
