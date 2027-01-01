"use client";

import {useCallback, useEffect, useState, type ReactNode} from "react";
import Link from "next/link";
import {AlertTriangle, ArrowLeft, Bike, CalendarClock, Clock, Mail, MapPin, Phone, Printer, Route, XCircle, type LucideIcon} from "lucide-react";
import {AdminDeliveryProofCard} from "@/components/admin/orders/AdminDeliveryProofCard";
import {AdminOrderSupportCard} from "@/components/admin/orders/AdminOrderSupportCard";
import {focusRing} from "@/components/store/StoreFormFields";
import {OrderDetailSkeleton} from "@/components/store/orders/OrderDetailSkeleton";
import {OrderTimeline} from "@/components/store/orders/OrderTimeline";
import {StatusBadge} from "@/components/store/orders/StatusBadge";
import {useDeliveryChecks} from "@/hooks/useDeliveryChecks";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminOrderDetail} from "@/types/adminWorkspace";
import {adminOrderStatus, formatCents, openOrderIssues, scheduledWindowLabel, sentenceLabel} from "@/utils/adminOrders";
import {displayOrderNumber, formatOrderDate} from "@/utils/orderDisplay";
import {formatProductName} from "@/utils/productDisplay";

const cardClass = "rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 print:break-inside-avoid";
const contactLink = "rounded font-medium text-orange-700 outline-none hover:text-orange-800 focus-visible:ring-2 focus-visible:ring-orange-500";
const dateLabel = (value: string | null) => formatOrderDate(value ? new Date(value) : null);

function BackLink() {
  return (
    <Link href="/orders" className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 print:hidden ${focusRing}`}>
      <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All orders
    </Link>
  );
}

function Fact({icon: Icon, label, children}: {icon: LucideIcon; label: string; children: ReactNode}) {
  return (
    <div className="flex items-start gap-3">
      <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="mt-0.5 break-words text-sm text-slate-800">{children}</dd>
      </div>
    </div>
  );
}

function PersonCard({title, name, children}: {title: string; name: string; children?: ReactNode}) {
  return (
    <section className={cardClass}>
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 break-words text-sm font-medium text-slate-700">{name}</p>
      <dl className="mt-4 space-y-3.5 border-t border-slate-100 pt-4 empty:hidden">{children}</dl>
    </section>
  );
}

function ItemsCard({order}: {order: AdminOrderDetail}) {
  const {pricing, items} = order;
  const isPickup = order.fulfillmentType === "pickup";
  const money = (amount: number) => formatCents(amount, pricing.currency);
  const units = items.reduce((total, item) => total + item.quantity, 0);
  const lines = [
    {label: "Subtotal", amount: pricing.subtotalAmount},
    {label: isPickup ? "Pickup fee" : "Delivery fee", amount: pricing.deliveryFeeAmount},
    {label: "Service fee", amount: pricing.serviceFeeAmount},
    {label: "Tax", amount: pricing.taxAmount},
    ...(isPickup ? [] : [{label: "Driver tip", amount: pricing.tipAmount}]),
  ];

  return (
    <section className={cardClass}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900">Items</h2>
        <p className="text-sm text-slate-500">{units} {units === 1 ? "unit" : "units"}</p>
      </div>
      <ul className="mt-2 divide-y divide-slate-100">
        {items.map((item, index) => (
          <li key={index} className="flex items-start gap-3 py-3.5">
            <span className={`mt-px shrink-0 rounded-md px-1.5 text-sm font-bold tabular-nums ${item.quantity > 1 ? "bg-orange-600 text-white" : "bg-slate-100 text-slate-700"}`}>{item.quantity}×</span>
            <span className="min-w-0 flex-1 text-sm">
              <span className="block break-words font-medium text-slate-900">{formatProductName(item.name)}</span>
              {item.quantity > 1 && item.unitPriceAmount > 0 && <span className="mt-0.5 block tabular-nums text-slate-500">{money(item.unitPriceAmount)} each{item.freeQuantity > 0 ? ` · ${item.freeQuantity} free` : ""}</span>}
            </span>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">{money(item.lineTotalAmount)}</span>
          </li>
        ))}
      </ul>
      <dl className="space-y-2.5 border-t border-slate-100 pt-4">
        {lines.map((line) => (
          <div key={line.label} className="flex items-baseline justify-between gap-4 text-sm text-slate-600">
            <dt>{line.label}</dt>
            <dd className="font-medium tabular-nums text-slate-900">{money(line.amount)}</dd>
          </div>
        ))}
        {Boolean(pricing.waivedDeliveryFeeAmount) && (
          <div className="flex items-baseline justify-between gap-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
            <dt>Free delivery, first order. LIA pays</dt>
            <dd className="font-medium tabular-nums">{money(pricing.waivedDeliveryFeeAmount ?? 0)}</dd>
          </div>
        )}
      </dl>
      <div className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-orange-50 px-4 py-3">
        <p className="text-sm font-semibold text-orange-900">
          Customer total
          <span className="mt-0.5 block text-xs font-medium">{sentenceLabel(order.payment.status)}{order.payment.paidAt && ` · ${dateLabel(order.payment.paidAt)}`}</span>
        </p>
        <p className="text-xl font-bold tabular-nums text-orange-700">{money(pricing.totalAmount)}</p>
      </div>
    </section>
  );
}

function DeliveryCard({order}: {order: AdminOrderDetail}) {
  const {delivery} = order;
  if (order.fulfillmentType === "pickup") {
    return <PersonCard title="Pickup" name="The customer collects this order. No driver needed." />;
  }
  return (
    <PersonCard title="Delivery" name={delivery.driverName ?? "No driver assigned"}>
      <Fact icon={Bike} label="LIA Delivery">
        {delivery.shipdayStatus && delivery.shipdayStatus !== "not_created" ? sentenceLabel(delivery.shipdayStatus) : "Not started"}
        {delivery.lastSyncAt && <span className="block text-xs text-slate-500">Updated {dateLabel(delivery.lastSyncAt)}</span>}
      </Fact>
      {delivery.distanceMiles !== null && <Fact icon={Route} label="Distance">{Number(delivery.distanceMiles.toFixed(1))} miles</Fact>}
      {delivery.estimatedMinutes !== null && <Fact icon={Clock} label="Estimated time">{Math.round(delivery.estimatedMinutes)} min</Fact>}
    </PersonCard>
  );
}

function ActivityCard({history}: {history: AdminOrderDetail["history"]}) {
  return (
    <section className={cardClass}>
      <h2 className="text-base font-semibold text-slate-900">Activity</h2>
      {history.length === 0 ? <p className="mt-3 text-sm text-slate-500">Nothing recorded yet.</p> : (
        <ol className="mt-4">
          {history.map((event, index) => (
            <li key={index} className="relative flex gap-3 pb-5 last:pb-0">
              {index < history.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[5px] top-3 w-0.5 bg-slate-200" />}
              <span aria-hidden="true" className={`relative mt-1.5 h-3 w-3 shrink-0 rounded-full ${event.status === "cancelled" ? "bg-red-600" : "bg-orange-600"}`} />
              <div className="min-w-0 flex-1 sm:flex sm:items-start sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{sentenceLabel(event.status)}</p>
                  {event.note && <p className="mt-0.5 break-words text-sm text-slate-600">{event.note}</p>}
                </div>
                <p className="mt-0.5 shrink-0 text-xs text-slate-500">{dateLabel(event.timestamp)}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function OrderDetails({order}: {order: AdminOrderDetail}) {
  const status = adminOrderStatus(order.status);
  const isPickup = order.fulfillmentType === "pickup";
  const issues = openOrderIssues(order);
  const scheduled = scheduledWindowLabel(order);
  const cancelled = status === "cancelled";

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header>
        <BackLink />
        <div className="mt-3 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="break-all text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{displayOrderNumber(order.orderNumber)}</h1>
              <StatusBadge status={status} size="sm" />
            </div>
            <p className="mt-1.5 text-sm text-slate-500">{isPickup ? "Pickup" : "Delivery"} · {dateLabel(order.createdAt)}</p>
          </div>
          <button data-admin-read-action type="button" onClick={() => window.print()} aria-label="Print order" className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 print:hidden sm:px-4 ${focusRing}`}>
            <Printer aria-hidden="true" className="h-4 w-4" /> <span className="hidden sm:inline">Print</span>
          </button>
        </div>
      </header>

      {cancelled ? (
        <section className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900">
          <XCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <h2 className="font-semibold">This order was cancelled</h2>
            {order.delivery.cancellationReason && <p className="mt-1 text-sm">Reason: {order.delivery.cancellationReason}</p>}
          </div>
        </section>
      ) : (
        <OrderTimeline order={{
          status,
          fulfillmentType: order.fulfillmentType,
          statusHistory: order.history.flatMap((event) => event.timestamp
            ? [{status: adminOrderStatus(event.status), timestamp: new Date(event.timestamp)}]
            : []),
        }} />
      )}

      {issues.length > 0 && (
        <section className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950">
          <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <h2 className="font-semibold">Needs a look: {issues.join(", ").toLowerCase()}</h2>
            {!cancelled && order.delivery.cancellationReason && <p className="mt-1 text-sm">Reason: {order.delivery.cancellationReason}</p>}
          </div>
        </section>
      )}

      {scheduled && (
        <section className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-5">
          <CalendarClock aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" />
          <div>
            <h2 className="font-semibold text-slate-900">Scheduled {isPickup ? "pickup" : "delivery"}</h2>
            <p className="mt-0.5 text-sm text-slate-600">{scheduled}</p>
          </div>
        </section>
      )}

      {/* Phones: support, proof of delivery and items, the people involved, then activity. */}
      <div className="grid items-start gap-5 lg:grid-cols-3 lg:grid-rows-[auto_1fr]">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <AdminOrderSupportCard orderId={order.id} />
          {!isPickup && status === "completed" && <AdminDeliveryProofCard orderId={order.id} />}
          <ItemsCard order={order} />
        </div>
        <div className="min-w-0 space-y-5 lg:col-start-3 lg:row-span-2 lg:row-start-1">
          <PersonCard title="Customer" name={order.customer.name}>
            {order.customer.phone && <Fact icon={Phone} label="Phone"><a href={`tel:${order.customer.phone}`} className={contactLink}>{order.customer.phone}</a></Fact>}
            {order.customer.email && <Fact icon={Mail} label="Email"><a href={`mailto:${order.customer.email}`} className={contactLink}>{order.customer.email}</a></Fact>}
            {!isPickup && order.customer.address && <Fact icon={MapPin} label="Delivery address">{order.customer.address}</Fact>}
          </PersonCard>
          <PersonCard title="Store" name={order.store.name}>
            {order.store.phone && <Fact icon={Phone} label="Phone"><a href={`tel:${order.store.phone}`} className={contactLink}>{order.store.phone}</a></Fact>}
            {order.store.address && <Fact icon={MapPin} label="Address">{order.store.address}</Fact>}
          </PersonCard>
          <DeliveryCard order={order} />
        </div>
        <div className="min-w-0 lg:col-span-2 lg:row-start-2"><ActivityCard history={order.history} /></div>
      </div>
    </div>
  );
}

export function AdminOrderDetailView({orderId}: {orderId: string}) {
  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback((fresh = true) => (fresh ? adminWorkspaceClientService.getOrder.fresh(orderId) : adminWorkspaceClientService.getOrder(orderId))
    .then((result) => {
      setOrder(result);
      setFailed(false);
    })
    .catch((error: unknown) => {
      console.error("Failed to load the order:", error);
      setFailed(true);
    }), [orderId]);

  useEffect(() => {
    void load(false);
  }, [load]);

  useDeliveryChecks(order && {...order, deliveryStatus: order.delivery.shipdayStatus}, load);

  if (order && order.id === orderId) return <OrderDetails order={order} />;

  if (failed) {
    return (
      <div className="mx-auto max-w-7xl">
        <BackLink />
        <section className="mx-auto mt-10 max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 text-center sm:p-8">
          <h1 className="text-xl font-bold tracking-tight">This order didn’t load</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">It may not be a paid order, or the connection dropped.</p>
          <button data-admin-read-action type="button" onClick={() => void load()} className={`mt-6 h-12 w-full rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 ${focusRing}`}>Try again</button>
        </section>
      </div>
    );
  }

  return <OrderDetailSkeleton />;
}
