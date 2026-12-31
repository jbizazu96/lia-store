"use client";

import Link from "next/link";
import {useState} from "react";
import {ArrowLeft, Printer} from "lucide-react";
import type {Order} from "@/types/order";
import {displayOrderNumber, formatOrderDate} from "@/utils/orderDisplay";
import {PrintTicketDialog} from "./PrintTicketDialog";
import {StatusBadge} from "./StatusBadge";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2";

export function OrderDetailHeader({order}: {order: Order}) {
  const [printing, setPrinting] = useState(false);

  return (
    <header>
      <Link href="/store-orders" className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 print:hidden ${focusRing}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All orders
      </Link>
      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="break-all text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{displayOrderNumber(order.orderNumber)}</h1>
            <StatusBadge status={order.status} size="sm" />
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            {order.fulfillmentType === "pickup" ? "Pickup" : "Delivery"} · {formatOrderDate(order.payment?.paidAt ?? order.createdAt)}
          </p>
        </div>
        {/* A cancelled order has no bag. */}
        {order.status !== "cancelled" && <button
          type="button"
          onClick={() => setPrinting(true)}
          className={`inline-flex h-12 shrink-0 items-center justify-center gap-2.5 rounded-xl bg-orange-700 px-6 text-base font-bold text-white shadow-md shadow-orange-900/20 transition-colors hover:bg-orange-800 active:bg-orange-900 print:hidden ${focusRing}`}
        >
          <Printer aria-hidden="true" className="h-5 w-5" /> Print ticket
        </button>}
      </div>
      {printing && order.status !== "cancelled" && <PrintTicketDialog order={order} onClose={() => setPrinting(false)} />}
    </header>
  );
}
