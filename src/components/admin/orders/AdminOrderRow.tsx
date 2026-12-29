import Link from "next/link";
import {AlertTriangle, Bike, CalendarClock, ChevronRight, ShoppingBag, Store} from "lucide-react";
import {StatusBadge} from "@/components/store/orders/StatusBadge";
import type {AdminOrderListItem} from "@/types/adminWorkspace";
import {adminOrderStatus, formatCents, openOrderIssues, scheduledWindowLabel, sentenceLabel} from "@/utils/adminOrders";
import {displayOrderNumber, formatOrderDate} from "@/utils/orderDisplay";

export function AdminOrderRow({order}: {order: AdminOrderListItem}) {
  const isPickup = order.fulfillmentType === "pickup";
  const status = adminOrderStatus(order.status);
  const finished = status === "completed" || status === "cancelled";
  const issues = openOrderIssues(order);
  const scheduled = finished ? null : scheduledWindowLabel(order);
  const FulfillmentIcon = isPickup ? ShoppingBag : Bike;

  return (
    <Link
      href={`/admin/orders/${order.id}`}
      aria-label={`View order ${displayOrderNumber(order.orderNumber)}`}
      className="group flex items-start gap-3 px-4 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5 lg:items-center"
    >
      <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-50 text-sm font-semibold uppercase text-orange-700 sm:flex">
        {order.customerName.trim().charAt(0) || "C"}
      </span>

      <div className="grid min-w-0 flex-1 gap-2.5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center lg:gap-5">
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{order.customerName}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">{displayOrderNumber(order.orderNumber)}</p>
          <p className="mt-0.5 text-xs text-slate-500">{formatOrderDate(order.createdAt ? new Date(order.createdAt) : null)}</p>
        </div>

        <div className="min-w-0 space-y-1 text-sm">
          <p className="flex min-w-0 items-center gap-1.5 text-slate-700">
            <Store aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{order.storeName}</span>
          </p>
          <p className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
            <FulfillmentIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="shrink-0 font-medium text-slate-700">{isPickup ? "Pickup" : "Delivery"}</span>
            {!isPickup && <span className="truncate">{order.driverName ?? (finished ? "No driver recorded" : "No driver yet")}</span>}
          </p>
          {scheduled && (
            <p className="flex min-w-0 items-start gap-1.5 text-xs text-slate-700">
              <CalendarClock aria-hidden="true" className="mt-px h-3.5 w-3.5 shrink-0 text-slate-400" /> {scheduled}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={status} size="sm" />
          {issues.map((issue) => (
            <span key={issue} className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
              <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" /> {issue}
            </span>
          ))}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <div className="text-right lg:w-24">
          <p className="font-semibold tabular-nums text-slate-900">{formatCents(order.totalAmount, order.currency)}</p>
          <p className="text-xs text-slate-500">{sentenceLabel(order.paymentStatus)}</p>
        </div>
        <ChevronRight aria-hidden="true" className="h-5 w-5 text-slate-300 transition-colors group-hover:text-orange-600" />
      </div>
    </Link>
  );
}
