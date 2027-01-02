import type {ReactNode} from "react";
import {Bike, Check, ChefHat, House, Send, ShoppingBag, Store, X, type LucideIcon} from "lucide-react";
import {isOrderActive, orderStages, orderStageTimes, orderStatusLabel, orderStatusText} from "../../../../shared/order/customerOrder";
import type {Order} from "@/types/order";

/* Through the middle of four equal columns, a little up and down like LIA's road everywhere. */
const ROAD = "M-40 34 C 40 34, 60 66, 125 66 C 250 66, 250 34, 375 34 C 500 34, 500 66, 625 66 C 750 66, 750 34, 875 34 C 940 34, 960 50, 1040 50";
const HEIGHTS = [66, 34, 66, 34];

const hour = new Intl.DateTimeFormat("en-US", {hour: "numeric", minute: "2-digit"});
const day = new Intl.DateTimeFormat("en-US", {month: "short", day: "numeric"});

function stopIcons(pickup: boolean, dish: boolean): LucideIcon[] {
  return [Send, dish ? ChefHat : ShoppingBag, ...(pickup ? [Store, Check] : [Bike, House])];
}

/** The four parts of an order as stops on LIA's road. The road is darker up to where the order is. */
export function OrderStops({order}: {order: Order}) {
  const {titles, current} = orderStages(order);
  const times = orderStageTimes(order);
  const finished = order.status === "completed";
  const icons = stopIcons(order.fulfillmentType === "pickup", order.items.some(({choices}) => choices?.length));
  const line = <path d={ROAD} fill="none" vectorEffect="non-scaling-stroke" />;
  /* To the middle of the stop, or the whole road. */
  const done = finished ? 100 : current * 25 + 12.5;
  const svg = "absolute inset-0 h-full w-full";

  return (
    <div className="relative mt-5 sm:mt-7">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[78px] sm:h-[100px]">
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className={`${svg} stroke-[#fde3cb] [stroke-width:26] sm:[stroke-width:34]`}>{line}</svg>
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" style={{clipPath: `inset(0 ${100 - done}% 0 0)`}} className={`${svg} stroke-orange-300 transition-[clip-path] duration-1000 [stroke-width:26] motion-reduce:transition-none sm:[stroke-width:34]`}>{line}</svg>
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className={`${svg} stroke-white [stroke-dasharray:10_12] [stroke-linecap:round] [stroke-width:2.5]`}>{line}</svg>
      </div>
      <ol aria-label="Where your order is" className="relative grid grid-cols-4">
        {titles.map((title, index) => {
          const here = index === current && !finished;
          const reached = index <= current;
          const Icon = reached && !here ? Check : icons[index];
          const time = times[index];
          return (
            <li key={title} aria-current={index === current ? "step" : undefined} className="flex flex-col items-center px-1 text-center">
              <span aria-hidden="true" className="relative h-[90px] w-full sm:h-[108px]"><span className="absolute inset-x-0 top-0 h-[78px] sm:h-[100px]">
                <span style={{top: `${HEIGHTS[index]}%`}} className="absolute left-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center sm:scale-[1.17]">
                  {here && <span className="absolute -inset-1.5 rounded-full bg-orange-600/20 motion-safe:animate-pulse" />}
                  <span className={`relative flex h-12 w-12 items-center justify-center rounded-full ${here ? "bg-orange-700 text-white" : reached ? "bg-white text-orange-700 shadow-sm" : "bg-white text-stone-400"}`}><Icon className="h-5 w-5" strokeWidth={reached ? 2.5 : 2} /></span>
                </span></span>
              </span>
              <span className={`text-[13px] leading-[18px] sm:text-base sm:leading-6 ${index === current ? "font-bold" : reached ? "font-semibold" : "text-slate-600"}`}>{title}{reached && !here && <span className="sr-only">, done</span>}</span>
              {time && <span className="text-xs leading-4 text-slate-600 sm:text-sm sm:leading-5">{time.toDateString() === new Date().toDateString() ? "" : `${day.format(time)}, `}{hour.format(time)}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The top of an order: where it is now, in words and on the road. */
export function OrderRoad({order, action}: {order: Order; action?: ReactNode}) {
  const cancelled = order.status === "cancelled";
  return (
    <section aria-label="Status" className={`overflow-hidden rounded-3xl ${cancelled ? "bg-stone-100" : "bg-[#fff7ef]"}`}>
      <div className="flex flex-col gap-4 px-5 pt-5 sm:flex-row sm:items-start sm:justify-between sm:px-8 sm:pt-7">
        <div className="min-w-0">
          <p className="break-words text-sm text-slate-700 sm:text-[15px]">{order.store.name.trim()}{order.orderNumber && ` · ${order.orderNumber}`}</p>
          <div aria-live="polite">
            <h1 className="mt-1 flex items-center gap-3 text-balance text-[28px] font-bold leading-9 tracking-tight sm:text-4xl sm:leading-[44px]">
              {cancelled && <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-red-700"><X className="h-5 w-5" strokeWidth={2.5} /></span>}
              {orderStatusLabel(order.status, order.fulfillmentType)}
            </h1>
            <p className="mt-1.5 max-w-xl break-words text-[15px] leading-6 text-slate-700 sm:text-base">{cancelled && "Reason: "}{isOrderActive(order) || cancelled ? orderStatusText(order) : order.fulfillmentType === "pickup" ? "You have your order." : "Your order arrived."}</p>
          </div>
        </div>
        {action}
      </div>
      <div className="pb-6 sm:pb-8">{!cancelled && <OrderStops order={order} />}</div>
    </section>
  );
}
