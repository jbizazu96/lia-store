"use client";

import {useId, useState} from "react";
import {ChevronDown} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import type {DriverPayment} from "@/types/driverWorkspace";
import {formatMoney} from "@/utils/formatMoney";

const STATUS: Record<DriverPayment["status"], {label: string; color: string; note?: string}> = {
  paid: {label: "Sent", color: "bg-green-50 text-green-700"},
  pending: {label: "Not sent yet", color: "bg-amber-50 text-amber-800"},
  failed: {label: "Didn’t go through", color: "bg-red-50 text-red-700", note: "LIA will look into it. You can also write to us from Account."},
};

function when(value: string | null, timeOnly: boolean, timeZone?: string): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-US", {
    ...(timeOnly ? {} : {weekday: "short", month: "short", day: "numeric"}),
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(new Date(value));
}

interface DeliveryPayRowProps {
  payment: DriverPayment;
  /** Under a heading that already names the day. */
  timeOnly?: boolean;
  timeZone?: string;
}

/** One delivery. Opens to show what its pay is made of. */
export function DeliveryPayRow({payment, timeOnly = false, timeZone}: DeliveryPayRowProps) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const status = STATUS[payment.status];
  const split = payment.deliveryPay !== null && payment.tip !== null
    ? [["Delivery pay", payment.deliveryPay], [payment.tip > 0 ? "Tip, all yours" : "Tip", payment.tip]] as const
    : null;

  return (
    /* Side by side only where the row itself is wide, not the screen. */
    <li className="@container">
      <button type="button" aria-expanded={open} aria-controls={detailsId} onClick={() => setOpen(!open)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-left transition-colors hover:bg-slate-50 ${focusRing}`}>
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm font-semibold text-slate-900">{payment.storeName || payment.orderNumber || "Delivery"}</span>
          <span className="mt-0.5 block text-xs text-slate-500">{when(payment.paidAt ?? payment.createdAt, timeOnly, timeZone)}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1 @md:flex-row-reverse @md:items-center @md:gap-4">
          <span className="font-bold tabular-nums text-slate-900 @md:w-20 @md:text-right">{formatMoney(payment.amount)}</span>
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.color}`}>{status.label}</span>
        </span>
        <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 text-slate-400 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
      </button>
      <div id={detailsId} hidden={!open} className="mx-3 mb-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
        <dl className="space-y-2">
          {split?.map(([label, amount]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-slate-600">{label}</dt>
              <dd className="font-medium tabular-nums text-slate-900">{formatMoney(amount)}</dd>
            </div>
          ))}
          {payment.orderNumber && (
            <div className="flex justify-between gap-4">
              <dt className="shrink-0 text-slate-600">Order</dt>
              <dd className="min-w-0 break-words text-right font-medium text-slate-900">{payment.orderNumber}</dd>
            </div>
          )}
        </dl>
        {!split && <p className="mt-2 text-slate-600 first:mt-0">We can’t show the tip apart for this one.</p>}
        {status.note && <p className="mt-2 text-slate-600">{status.note}</p>}
      </div>
    </li>
  );
}
