import {Check} from "lucide-react";
import {ORDER_STATUS_STEPS} from "@/config/orderStatus";
import type {Order} from "@/types/order";
import {getStatusTimestamp} from "@/utils/orderDisplay";

const stepTime = new Intl.DateTimeFormat("en-US", {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"});

export function OrderTimeline({order}: {order: Pick<Order, "status" | "fulfillmentType" | "statusHistory">}) {
  const isPickup = order.fulfillmentType === "pickup";
  const steps = ORDER_STATUS_STEPS
    .filter((step) => !isPickup || step.key !== "out_for_delivery")
    .map((step) => ({
      ...step,
      label: step.key === "pending" ? "Received" : step.key === "ready_for_pickup" ? (isPickup ? "Ready for customer" : "Ready for driver") : step.label,
    }));
  const current = Math.max(0, steps.findIndex((step) => step.key === order.status));
  const finished = order.status === "completed";

  return (
    <section aria-label="Order progress" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      {/* Phones: one bar and the current step. */}
      <div className="sm:hidden">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-semibold text-slate-900">{steps[current].label}</p>
          <p className="text-sm tabular-nums text-slate-500">Step {current + 1} of {steps.length}</p>
        </div>
        <div aria-hidden="true" className="mt-3 flex gap-1.5">
          {steps.map((step, index) => (
            <span key={step.key} className={`h-1.5 flex-1 rounded-full ${index <= current ? "bg-orange-600" : "bg-slate-200"}`} />
          ))}
        </div>
      </div>

      <ol className="hidden sm:flex">
        {steps.map((step, index) => {
          const done = index < current || finished;
          const active = index === current && !finished;
          const timestamp = getStatusTimestamp(order.statusHistory, step.key);
          const Icon = done ? Check : step.icon;

          return (
            <li key={step.key} aria-current={active ? "step" : undefined} className="relative flex min-w-0 flex-1 flex-col items-center px-1 text-center">
              {index > 0 && (
                <span aria-hidden="true" className={`absolute right-1/2 top-5 h-0.5 w-full -translate-y-1/2 ${index <= current ? "bg-orange-600" : "bg-slate-200"}`} />
              )}
              <span
                className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full ${
                  done
                    ? "bg-orange-600 text-white"
                    : active
                      ? "bg-white text-orange-600 ring-2 ring-orange-600"
                      : "bg-slate-100 text-slate-400"
                }`}
              >
                <Icon aria-hidden="true" className="h-5 w-5" />
              </span>
              <span className={`mt-2.5 text-sm ${active ? "font-semibold text-orange-700" : done ? "font-medium text-slate-900" : "text-slate-500"}`}>{step.label}</span>
              {timestamp && <span className="mt-0.5 text-xs text-slate-500">{stepTime.format(timestamp)}</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
