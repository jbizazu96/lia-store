import Link from "next/link";
import {AlertTriangle, Bike, CalendarClock, ChevronRight, ShoppingBag, Store} from "lucide-react";
import type {AdminOrderListItem} from "@/types/adminWorkspace";
import {adminOrderStatus, formatCents, openOrderIssues, scheduledWindowLabel, sentenceLabel} from "@/utils/adminOrders";
import {displayOrderNumber, formatOrderDateOnly} from "@/utils/orderDisplay";
import {orderStops, orderWords} from "@/utils/orderWords";
import {timeSince} from "@/utils/waitingTime";

/** What is happening to the order, and how far along its road it is. */
function Progress({order}: {order: AdminOrderListItem}) {
  const status = adminOrderStatus(order.status);
  const stops = orderStops(order.fulfillmentType);
  const current = stops.indexOf(status);

  return (
    <div className="min-w-0">
      <p className={`text-sm font-semibold ${status === "cancelled" ? "text-red-700" : status === "completed" ? "text-green-800" : "text-slate-900"}`}>{orderWords(status, order.fulfillmentType).sentence}</p>
      {status !== "cancelled" && status !== "completed" && (
        <div aria-hidden="true" className="mt-2 flex max-w-60 gap-1">
          {stops.map((stop, index) => <span key={stop} className={`h-1.5 flex-1 rounded-full ${index <= current ? "bg-orange-600" : "bg-slate-200"}`} />)}
        </div>
      )}
    </div>
  );
}

export function AdminOrderRow({order}: {order: AdminOrderListItem}) {
  const isPickup = order.fulfillmentType === "pickup";
  const status = adminOrderStatus(order.status);
  const finished = status === "completed" || status === "cancelled";
  const issues = openOrderIssues(order);
  const scheduled = finished ? null : scheduledWindowLabel(order);
  const since = finished ? null : timeSince(order.createdAt);
  const FulfillmentIcon = isPickup ? ShoppingBag : Bike;

  return (
    <Link
      href={`/orders/${order.id}`}
      aria-label={`View order ${displayOrderNumber(order.orderNumber)}`}
      className="group flex items-start gap-3 px-4 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5 lg:items-center"
    >
      <div className="grid min-w-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-6">
        <div className="min-w-0 space-y-2">
          <Progress order={order} />
          {issues.length > 0 && (
            <p className="flex flex-wrap gap-1.5">
              {issues.map((issue) => <span key={issue} className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900"><AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" /> {issue}</span>)}
            </p>
          )}
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">{order.customerName}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">{displayOrderNumber(order.orderNumber)}</p>
        </div>

        <div className="min-w-0 space-y-1 text-sm text-slate-700">
          <p className="flex min-w-0 items-center gap-1.5"><Store aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-slate-400" /> <span className="truncate">{order.storeName}</span></p>
          <p className="flex min-w-0 items-center gap-1.5">
            <FulfillmentIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="min-w-0 break-words">{isPickup ? "Customer collects it" : order.driverName ?? (finished ? "No driver recorded" : issues.includes("No driver yet") ? "Delivery" : "No driver yet")}</span>
          </p>
          {scheduled && <p className="flex min-w-0 items-start gap-1.5"><CalendarClock aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" /> <span>For {scheduled}</span></p>}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <div className="text-right lg:w-28">
          <p className="font-semibold tabular-nums text-slate-900">{formatCents(order.totalAmount, order.currency)}</p>
          {order.paymentStatus !== "paid" && <p className="text-xs font-medium text-slate-700">{sentenceLabel(order.paymentStatus)}</p>}
          <p className="mt-0.5 max-w-24 text-xs text-slate-500 lg:max-w-none">{since ? `${since} ago` : formatOrderDateOnly(order.createdAt ? new Date(order.createdAt) : null)}</p>
        </div>
        <ChevronRight aria-hidden="true" className="h-4 w-4 text-slate-300 transition-colors group-hover:text-orange-600" />
      </div>
    </Link>
  );
}
