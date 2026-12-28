"use client";

/*
|--------------------------------------------------------------------------
| Store Order Card
|--------------------------------------------------------------------------
|
| Displays a summary of one customer order as a row in the store order list.
|
*/

import Link from "next/link";
import {ArrowRight, Bike, ChevronRight, ShoppingBag} from "lucide-react";
import {ScheduledFulfillmentNotice} from "@/components/orders/ScheduledFulfillmentNotice";
import type {StoreWording} from "@/config/storeWording";
import type {Order} from "@/types/order";
import {formatMoney} from "@/utils/formatMoney";
import {displayOrderNumber, formatOrderDate} from "@/utils/orderDisplay";
import {OrderInvestigationNotice} from "./OrderInvestigationNotice";
import {StatusBadge} from "./StatusBadge";

interface OrderCardProps {
  order: Order;
  wording: Pick<StoreWording, "business">;
  hideFinancials?: boolean;
  /** False for staff who can only read orders. */
  canManage?: boolean;
}

export function OrderCard({order, wording, hideFinancials = false, canManage = true}: OrderCardProps) {
  const isPickup = order.fulfillmentType === "pickup";
  const isFinished = order.status === "completed" || order.status === "cancelled";
  const needsAcceptance = order.status === "pending" && canManage;
  const netEarning = order.storeFinancials?.netStoreEarning;
  const hasNetEarning = netEarning !== null && netEarning !== undefined;
  const amount = hasNetEarning
    ? netEarning
    : order.storeFinancials?.grossStoreAmount ?? order.pricing.subtotal + order.pricing.tax;
  const unitCount = order.items.reduce((total, item) => total + Math.max(0, item.quantity || 0), 0);
  const itemSummary = order.items.map((item) => `${item.quantity}× ${item.name}`).join(", ");
  const FulfillmentIcon = isPickup ? ShoppingBag : Bike;

  return (
    <Link
      href={`/store/store-orders/${order.id}`}
      aria-label={`View details for order ${displayOrderNumber(order.orderNumber)}`}
      className={`group block px-4 py-4 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:px-5 ${
        needsAcceptance ? "bg-orange-50/60 hover:bg-orange-50" : "hover:bg-slate-50"
      }`}
    >
      <div className="flex items-start gap-3 sm:gap-4 lg:items-center">
        <span
          className={`hidden h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold uppercase sm:flex ${
            needsAcceptance ? "bg-orange-600 text-white" : "bg-orange-50 text-orange-700"
          }`}
        >
          {order.customer.name.trim().charAt(0) || "C"}
        </span>

        <div className="grid min-w-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_9.5rem] lg:items-center lg:gap-5">
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900">{order.customer.name}</p>
            <p className="mt-0.5 truncate text-xs text-slate-500">{displayOrderNumber(order.orderNumber)}</p>
            <p className="mt-0.5 text-xs text-slate-500">{formatOrderDate(order.payment?.paidAt ?? order.createdAt)}</p>
          </div>

          <div className="min-w-0 text-sm">
            <p className="truncate text-slate-700" title={itemSummary}>
              <span className="font-medium text-slate-900">{unitCount} item{unitCount === 1 ? "" : "s"}</span>
              {itemSummary && <span className="text-slate-500"> · {itemSummary}</span>}
            </p>
            <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
              <FulfillmentIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="shrink-0 font-medium text-slate-700">{isPickup ? "Pickup" : "Delivery"}</span>
              <span className="truncate">{isPickup ? `at your ${wording.business}` : order.customer.address || "Address not set"}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={order.status} size="sm" />
            <OrderInvestigationNotice investigation={order.liaInvestigation} compact />
            {!isFinished && <ScheduledFulfillmentNotice order={order} compact />}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-3 self-stretch lg:flex-row lg:items-center lg:gap-4">
          {!hideFinancials && (
            <div className="text-right lg:w-24">
              <p className="font-semibold tabular-nums text-slate-900">{formatMoney(amount)}</p>
              <p className="text-xs text-slate-500">{hasNetEarning ? "Net" : "Before fees"}</p>
            </div>
          )}
          {needsAcceptance ? (
            <span className="mt-auto inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-orange-700 lg:mt-0 lg:w-[5.5rem] lg:justify-center">
              Review <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </span>
          ) : (
            <span className="mt-auto flex justify-end lg:mt-0 lg:w-[5.5rem]">
              <ChevronRight aria-hidden="true" className="h-5 w-5 text-slate-300 transition-colors group-hover:text-orange-600" />
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
