import Link from "next/link";
import {AlertTriangle, Bike, CheckCircle, ChevronRight, CircleOff, Clock, ReceiptText, RotateCcw, Send, Store, XCircle, type LucideIcon} from "lucide-react";
import type {MoneyRecord, MoneyStatus} from "@/utils/moneyRecords";
import {displayOrderNumber, formatOrderDate} from "@/utils/orderDisplay";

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

export function MoneyRow({record, linked}: {record: MoneyRecord; linked: boolean}) {
  const Icon = KIND_ICONS[record.kind];
  const {label, color} = MONEY_STATUS[record.status];
  const when = formatOrderDate(record.date ? new Date(record.date) : null);
  const content = (
    <>
      <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Icon className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-semibold text-slate-900">{record.title}</span>
        {record.detail && <span className="mt-0.5 block text-sm text-slate-600">{record.detail}</span>}
        {record.kind !== "order" && <span className="mt-0.5 block break-words text-xs text-slate-500">{displayOrderNumber(record.orderNumber)}</span>}
        <span className="mt-0.5 block text-xs text-slate-500">{record.status === "stuck" ? `Not sent since ${when}` : when}</span>
        {record.error && <span className="mt-1.5 block break-words text-xs font-medium text-red-700">{record.error}</span>}
        {record.attempts > 1 && record.status !== "done" && <span className="mt-0.5 block text-xs text-slate-500">Tried {record.attempts} times</span>}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1.5">
        <span className="text-sm font-semibold tabular-nums text-slate-900">{record.amount}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>{label}</span>
      </span>
    </>
  );
  const rowClass = "flex items-start gap-3 px-4 py-4 sm:gap-4 sm:px-5";
  if (!linked || !record.orderId) return <div className={rowClass}>{content}</div>;
  return (
    <Link href={`/admin/orders/${record.orderId}`} className={`group outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 ${rowClass}`}>
      {content}
      <ChevronRight aria-hidden="true" className="hidden h-4 w-4 shrink-0 self-center text-slate-300 group-hover:text-slate-500 sm:block" />
    </Link>
  );
}
