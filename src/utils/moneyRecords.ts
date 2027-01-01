import type {AdminMoneyRecord} from "@/types/adminWorkspace";
import {formatCents, sentenceLabel} from "@/utils/adminOrders";
import {displayOrderNumber} from "@/utils/orderDisplay";

export type MoneyView = "payouts" | "orders" | "refunds";
export type MoneyStatus = "waiting" | "sending" | "stuck" | "failed" | "partial" | "done" | "cancelled";

export interface MoneyRecord {
  id: string;
  orderId: string;
  orderNumber: string | null;
  kind: "store" | "driver" | "order" | "refund";
  /** Who gets the money, or the order's number. */
  title: string;
  /** What it is, such as why it was refunded. */
  detail: string;
  amount: string;
  status: MoneyStatus;
  date: string | null;
  error: string | null;
  /** How many times LIA tried to send it. */
  attempts: number;
}

const SAVED_STATUSES: Record<string, MoneyStatus> = {
  pending: "waiting",
  eligible: "waiting",
  processing: "sending",
  completed: "done",
  partially_completed: "partial",
  failed: "failed",
  cancelled: "cancelled",
};
const DAY_MS = 24 * 60 * 60 * 1000;

/** The statuses each list can have. */
export const MONEY_STATUSES: Record<MoneyView, MoneyStatus[]> = {
  payouts: ["waiting", "sending", "stuck", "failed", "done", "cancelled"],
  orders: ["waiting", "sending", "partial", "failed", "done", "cancelled"],
  refunds: ["waiting", "sending", "stuck", "partial", "failed", "done", "cancelled"],
};

/** LIA sends money every few minutes, so something unsent and unchanged for a day is stuck. */
export function moneyStatus(saved: string, updatedAt: string | null, now: number): MoneyStatus {
  const status = SAVED_STATUSES[saved] ?? "waiting";
  const unsent = status === "waiting" || status === "sending";
  return unsent && updatedAt && now - Date.parse(updatedAt) > DAY_MS ? "stuck" : status;
}

export function moneyRecord(view: MoneyView, item: AdminMoneyRecord, now: number): MoneyRecord {
  const base = {id: item.id, orderId: item.orderId, orderNumber: item.orderNumber, date: item.date, error: item.lastError, attempts: item.attemptCount};
  if (view === "orders") return {
    ...base,
    kind: "order",
    title: displayOrderNumber(item.orderNumber),
    detail: `${item.storeName ?? "Store"} ${formatCents(item.storeAmount, item.currency)}${item.driverAmount > 0 ? ` + driver ${formatCents(item.driverAmount, item.currency)}` : ", no driver pay"}`,
    amount: formatCents(item.storeAmount + item.driverAmount, item.currency),
    /* Its own date never changes, so it can't tell whether the order is stuck; its payouts do. */
    status: SAVED_STATUSES[item.status] ?? "waiting",
  };
  const status = moneyStatus(item.status, item.date, now);
  const amount = formatCents(item.amount, item.currency);
  if (view === "refunds") return {
    ...base, kind: "refund", amount, status,
    title: item.customerName ?? "Customer",
    detail: `${item.scope === "partial" ? "Partial refund" : "Full refund"} · ${sentenceLabel(item.reason)}`,
  };
  const driver = item.recipientType === "driver";
  return {
    ...base, kind: driver ? "driver" : "store", amount, status,
    title: (driver ? item.driverName : item.storeName) ?? (driver ? "Driver" : "Store"),
    detail: driver ? "Driver payout" : "Store payout",
  };
}

/** The day something happened, for the headings of a list: "Today", "Yesterday" or "Monday, December 28". */
export function moneyDay(date: string | null, now: number): string {
  if (!date) return "No date";
  const day = new Date(date);
  const today = new Date(now);
  const yesterday = new Date(now);
  yesterday.setDate(today.getDate() - 1);
  if (day.toDateString() === today.toDateString()) return "Today";
  if (day.toDateString() === yesterday.toDateString()) return "Yesterday";
  const year = day.getFullYear() === today.getFullYear() ? {} : {year: "numeric"} as const;
  return day.toLocaleDateString("en-US", {weekday: "long", month: "long", day: "numeric", ...year});
}
