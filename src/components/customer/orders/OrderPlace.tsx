"use client";

import {useMemo, useState, type ReactNode} from "react";
import {ArrowUpRight, ChevronDown, Clock, House, ReceiptText, Store, type LucideIcon} from "lucide-react";
import {linkButton} from "@/components/checkout/CheckoutBox";
import {OrderSteps} from "@/components/customer/orders/OrderSteps";
import {StreetMap} from "@/components/customer/ui/StreetMap";
import type {Order} from "@/types/order";
import {hasValidRouteCoordinates} from "../../../../shared/delivery/routing";
import {formatDateTime, orderSteps, scheduledTime} from "../../../../shared/order/customerOrder";

function Fact({icon: Icon, label, children}: {icon: LucideIcon; label: string; children: ReactNode}) {
  return (
    <div className="flex items-start gap-3.5 py-3.5">
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-[15px] leading-6"><dt className="text-sm leading-5 text-slate-600">{label}</dt><dd className="break-words">{children}</dd></div>
    </div>
  );
}

/** Where the order comes from and goes to, and when. */
export function OrderPlace({order}: {order: Order}) {
  const {store, customer, delivery} = order;
  const [showsSteps, setShowsSteps] = useState(false);
  const pickup = order.fulfillmentType === "pickup";
  const planned = scheduledTime(order);
  const note = (pickup ? order.pickup?.customerInstructions : delivery?.instructions)?.trim();
  const name = store.name.trim();
  const pins = useMemo(() => [
    ...(hasValidRouteCoordinates(store) ? [{kind: "store" as const, latitude: store.latitude, longitude: store.longitude, label: name}] : []),
    ...(!pickup && hasValidRouteCoordinates(customer) ? [{kind: "home" as const, latitude: customer.latitude, longitude: customer.longitude, label: "You"}] : []),
  ], [store, customer, pickup, name]);

  return (
    <section aria-label={pickup ? "Pickup" : "Delivery"} className="overflow-hidden rounded-2xl border border-slate-200">
      {order.status !== "cancelled" && pins.length > 0 && <StreetMap pins={pins} className="h-52 sm:h-64" />}
      <div className="px-5 py-2 sm:px-6 sm:py-3">
        <dl className="divide-y divide-slate-200/70">
          <Fact icon={Store} label={pickup ? "Pick up at" : "From"}>
            <p className="font-semibold">{name}</p>
            {store.address && <p className="text-slate-600">{store.address}</p>}
            {pickup && order.pickup?.instructions && <p className="mt-1 text-sm leading-5 text-slate-600">{order.pickup.instructions}</p>}
            {pickup && store.address && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${store.address}`)}`} target="_blank" rel="noreferrer" className={`mt-1 inline-flex items-center gap-1 ${linkButton}`}>Directions<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>}
          </Fact>
          {!pickup && <Fact icon={House} label="To"><p className="font-semibold">{customer.address}</p></Fact>}
          {note && <Fact icon={ReceiptText} label={pickup ? "Your note for the store" : "Your note for the driver"}>{note}</Fact>}
          <Fact icon={Clock} label={planned ? "Planned for" : "Ordered"}>
            <p>{planned || formatDateTime(order.createdAt)}</p>
            {planned && <p className="text-sm leading-5 text-slate-600">Ordered {formatDateTime(order.createdAt)}</p>}
            <button type="button" aria-expanded={showsSteps} onClick={() => setShowsSteps(!showsSteps)} className={`mt-1 inline-flex items-center gap-1 ${linkButton}`}>{showsSteps ? "Hide the steps" : "See every step and time"}<ChevronDown className={`h-4 w-4 transition ${showsSteps ? "rotate-180" : ""}`} aria-hidden="true" /></button>
            {showsSteps && <div className="pb-1 pt-4"><OrderSteps steps={orderSteps(order)} /></div>}
          </Fact>
        </dl>
      </div>
    </section>
  );
}
