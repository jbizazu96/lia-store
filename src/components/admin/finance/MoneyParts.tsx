"use client";

import {useState, type ReactNode} from "react";
import Link from "next/link";
import {AlertTriangle, Bike, CheckCircle, ChevronRight, CircleOff, Clock, ReceiptText, RotateCcw, Send, Store, XCircle, type LucideIcon} from "lucide-react";
import {RetryDialog} from "@/components/admin/operations/RetryDialog";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import type {MoneyRecord, MoneyStatus} from "@/utils/moneyRecords";
import {displayOrderNumber, formatOrderDate, formatOrderTime} from "@/utils/orderDisplay";
import {timeSince} from "@/utils/waitingTime";

export const MONEY_STATUS: Record<MoneyStatus, {label: string; color: string; icon: LucideIcon}> = {
  stuck: {label: "Stuck", color: "bg-red-100 text-red-800", icon: AlertTriangle},
  failed: {label: "Failed", color: "bg-red-100 text-red-800", icon: XCircle},
  waiting: {label: "Waiting", color: "bg-amber-100 text-amber-900", icon: Clock},
  sending: {label: "Sending", color: "bg-blue-100 text-blue-800", icon: Send},
  partial: {label: "Partly sent", color: "bg-amber-100 text-amber-900", icon: Clock},
  done: {label: "Sent", color: "bg-green-100 text-green-800", icon: CheckCircle},
  cancelled: {label: "Cancelled", color: "bg-slate-200 text-slate-800", icon: CircleOff},
};

const KIND_ICONS: Record<MoneyRecord["kind"], LucideIcon> = {store: Store, driver: Bike, order: ReceiptText, refund: RotateCcw};

/** "Try again" on failed money, for administrators who may use System status, where it also is. */
export function useMoneyRetry(): {retryFor: (record: MoneyRecord) => ReactNode; dialog: ReactNode} {
  const writable = useAdminAccess().canWrite("operations");
  const [selected, setSelected] = useState<{type: string; id: string} | null>(null);
  /* A failed payment stays failed until its next run. */
  const [retried, setRetried] = useState<string[]>([]);

  return {
    retryFor: (record) => {
      if (record.status !== "failed" || record.kind === "order") return null;
      if (retried.includes(record.id)) return <p role="status" className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-green-700"><CheckCircle aria-hidden="true" className="h-4 w-4 shrink-0" /> LIA will try again</p>;
      return writable && (
        <button data-admin-read-action type="button" aria-label={`Try again: ${record.amount} to ${record.title}`} onClick={() => setSelected({type: record.kind === "refund" ? "refund" : "transfer", id: record.id})} className={`inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}>
          <RotateCcw aria-hidden="true" className="h-4 w-4" /> Try again
        </button>
      );
    },
    dialog: selected && <RetryDialog job={selected} onClose={() => setSelected(null)} onRetried={(id) => { setRetried((ids) => [...ids, id]); setSelected(null); }} />,
  };
}

interface MoneyRowProps {
  record: MoneyRecord;
  /** Opens the order. */
  linked: boolean;
  /** Under a heading with the day, only the time is needed. */
  dayKnown?: boolean;
  /** Under a heading that says what is wrong, the status is not needed. */
  statusKnown?: boolean;
  action?: ReactNode;
}

/** Who gets the money, how much and how it went. */
export function MoneyRow({record, linked, dayKnown = false, statusKnown = false, action}: MoneyRowProps) {
  const Icon = KIND_ICONS[record.kind];
  const {label, color, icon: StatusIcon} = MONEY_STATUS[record.status];
  const date = record.date ? new Date(record.date) : null;
  const waited = record.status === "stuck" ? timeSince(record.date) : null;
  const facts = [
    record.kind !== "order" && displayOrderNumber(record.orderNumber),
    waited ? `Not sent for ${waited}` : dayKnown ? formatOrderTime(date) : formatOrderDate(date),
    record.attempts > 1 && record.status !== "done" && `Tried ${record.attempts} times`,
  ].filter(Boolean);
  const bad = record.status === "failed" || record.status === "stuck";
  const content = (
    <>
      <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${bad ? "bg-red-50 text-red-700" : "bg-orange-50 text-orange-600"}`}><Icon className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block break-words font-semibold text-slate-900">{record.title}</span>
        <span className="mt-0.5 block break-words text-sm text-slate-700">{record.detail}</span>
        <span className="mt-1 block break-words text-xs text-slate-600">{facts.join(" · ")}</span>
        {record.error && <span className="mt-2 block break-words rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{record.error}</span>}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1.5">
        <span className="font-semibold tabular-nums text-slate-900">{record.amount}</span>
        {!statusKnown && <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}><StatusIcon aria-hidden="true" className="h-3 w-3" /> {label}</span>}
      </span>
    </>
  );
  const rowClass = "flex min-w-0 flex-1 items-start gap-3 px-4 py-4 sm:gap-4 sm:px-5";
  return (
    <div className="flex flex-col sm:flex-row sm:items-center">
      {!linked || !record.orderId ? <div className={rowClass}>{content}</div> : (
        <Link href={`/orders/${record.orderId}`} className={`group outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 ${rowClass}`}>
          {content}
          <ChevronRight aria-hidden="true" className="hidden h-4 w-4 shrink-0 self-center text-slate-300 group-hover:text-slate-500 sm:block" />
        </Link>
      )}
      {action && <div className="-mt-1 pb-4 pl-[4.25rem] pr-4 sm:mt-0 sm:py-4 sm:pl-1 sm:pr-5">{action}</div>}
    </div>
  );
}
