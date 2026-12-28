import Link from "next/link";
import {ArrowLeft, Printer} from "lucide-react";
import type {Order} from "@/types/order";
import {displayOrderNumber, formatOrderDate} from "@/utils/orderDisplay";
import {StatusBadge} from "./StatusBadge";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2";

export function OrderDetailHeader({order}: {order: Order}) {
  return (
    <header>
      <Link href="/store/store-orders" className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 print:hidden ${focusRing}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All orders
      </Link>
      <div className="mt-3 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="break-all text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{displayOrderNumber(order.orderNumber)}</h1>
            <StatusBadge status={order.status} size="sm" />
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            {order.fulfillmentType === "pickup" ? "Pickup" : "Delivery"} · {formatOrderDate(order.payment?.paidAt ?? order.createdAt)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          aria-label="Print order"
          className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 print:hidden sm:px-4 ${focusRing}`}
        >
          <Printer aria-hidden="true" className="h-4 w-4" /> <span className="hidden sm:inline">Print</span>
        </button>
      </div>
    </header>
  );
}
