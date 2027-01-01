import type {ReactNode} from "react";
import {CalendarClock, Check} from "lucide-react";
import {ORDER_STATUS_CONFIG} from "@/config/orderStatus";
import type {AdminOrderDetail} from "@/types/adminWorkspace";
import {adminOrderStatus, scheduledWindowLabel} from "@/utils/adminOrders";
import {displayOrderNumber, formatOrderDate} from "@/utils/orderDisplay";
import {orderStops, orderWords} from "@/utils/orderWords";

const stopTime = new Intl.DateTimeFormat("en-US", {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"});

/** When the order first came to each stop. */
function stopTimes(history: AdminOrderDetail["history"]) {
  const times = new Map<string, Date>();
  history.forEach(({status, timestamp}) => {
    const stop = adminOrderStatus(status);
    if (timestamp && !times.has(stop)) times.set(stop, new Date(timestamp));
  });
  return times;
}

function RoadSoFar({order}: {order: AdminOrderDetail}) {
  const status = adminOrderStatus(order.status);
  const stops = orderStops(order.fulfillmentType);
  const current = stops.indexOf(status);
  const times = stopTimes(order.history);
  const last = stops.length - 1;

  return (
    <ol aria-label="Order progress" className="relative mt-7 flex">
      {stops.map((stop, index) => {
        const done = index < current || status === "completed";
        const here = index === current && !done;
        const time = index <= current ? times.get(stop) : undefined;
        const Icon = done ? Check : ORDER_STATUS_CONFIG[stop].icon;
        return (
          <li key={stop} aria-current={index === current ? "step" : undefined} className="relative flex min-w-0 flex-1 flex-col items-center text-center">
            {/* Each stop draws its own piece of the road. */}
            <span aria-hidden="true" className={`absolute top-2.5 h-5 bg-orange-500/70 print:hidden sm:top-4 ${index === 0 ? "left-1/2 right-0" : index === last ? "left-0 right-1/2" : "inset-x-0"}`}><span className="absolute inset-x-0 top-[9px] border-t-2 border-dashed border-orange-100" /></span>
            <span className={`relative flex h-10 w-10 items-center justify-center rounded-full border-4 sm:h-[3.25rem] sm:w-[3.25rem] ${
              done ? "border-orange-700 bg-white text-orange-700" : here ? "border-orange-200 bg-white text-orange-700 shadow-lg shadow-orange-950/30" : "border-orange-700 bg-orange-800 text-orange-200 print:border-slate-300 print:bg-white print:text-slate-400"
            }`}><Icon aria-hidden="true" className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={done || here ? 2.5 : 2} /></span>
            {/* Small phones have no room for every name; the sentence above says where the order is. */}
            <span className={`sr-only mt-2 text-sm sm:not-sr-only sm:mt-2 ${index <= current ? "font-semibold" : "text-orange-100"} print:text-slate-900`}>{orderWords(stop, order.fulfillmentType).label}</span>
            {time && <span className="mt-0.5 hidden text-balance px-1 text-xs text-orange-50 print:text-slate-600 sm:block">{stopTime.format(time)}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** The top of an order: what is happening to it, and the road from the store to the customer. */
export function OrderHero({order, action}: {order: AdminOrderDetail; action: ReactNode}) {
  const status = adminOrderStatus(order.status);
  const cancelled = status === "cancelled";
  const pickup = order.fulfillmentType === "pickup";
  const scheduled = scheduledWindowLabel(order);

  return (
    <header className={`overflow-hidden rounded-3xl px-5 py-6 text-white print:border print:border-slate-300 print:bg-white print:text-slate-900 sm:px-8 sm:py-7 ${cancelled ? "bg-slate-800" : "bg-orange-700"}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="break-all text-sm font-medium">{displayOrderNumber(order.orderNumber)}</p>
          <h1 className="mt-1 text-balance text-2xl font-bold tracking-tight sm:text-3xl">{orderWords(status, order.fulfillmentType).sentence}</h1>
          <p className="mt-2 text-pretty text-sm">{pickup ? "Pickup" : "Delivery"} · Ordered {formatOrderDate(order.createdAt ? new Date(order.createdAt) : null)}</p>
          {scheduled && <p className="mt-1 flex items-start gap-2 text-sm font-semibold"><CalendarClock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> <span>For {scheduled}</span></p>}
          {cancelled && order.delivery.cancellationReason && <p className="mt-3 break-words text-sm">Reason: {order.delivery.cancellationReason}</p>}
        </div>
        {action}
      </div>
      {!cancelled && <RoadSoFar order={order} />}
    </header>
  );
}
