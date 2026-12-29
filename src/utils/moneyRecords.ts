import type {AdminFinanceOverview} from "@/types/adminWorkspace";
import {formatCents, sentenceLabel} from "@/utils/adminOrders";
import {displayOrderNumber} from "@/utils/orderDisplay";

export type MoneyView = "payouts" | "orders" | "refunds";
export type MoneyStatus = "waiting" | "sending" | "stuck" | "failed" | "partial" | "done" | "cancelled";

export interface MoneyRecord {
  id: string;
  orderId: string;
  orderNumber: string | null;
  kind: "store" | "driver" | "order" | "refund";
  title: string;
  /** More about it, such as why it was refunded. */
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

/** LIA sends money every few minutes, so something unsent and unchanged for a day is stuck. */
export function moneyStatus(saved: string, updatedAt: string | null, now: number): MoneyStatus {
  const status = SAVED_STATUSES[saved] ?? "waiting";
  const unsent = status === "waiting" || status === "sending";
  return unsent && updatedAt && now - Date.parse(updatedAt) > DAY_MS ? "stuck" : status;
}

export function moneyRecords(overview: AdminFinanceOverview, now: number): Record<MoneyView, MoneyRecord[]> {
  return {
    payouts: overview.transfers.map((item) => ({
      id: item.id, orderId: item.orderId, orderNumber: item.orderNumber,
      kind: item.recipientType === "driver" ? "driver" : "store",
      title: item.recipientType === "driver" ? "Driver payout" : "Store payout",
      detail: "",
      amount: formatCents(item.amount, item.currency),
      status: moneyStatus(item.status, item.updatedAt, now),
      date: item.updatedAt, error: item.lastError, attempts: item.attemptCount,
    })),
    orders: overview.settlements.map((item) => ({
      id: item.id, orderId: item.orderId, orderNumber: item.orderNumber,
      kind: "order",
      title: displayOrderNumber(item.orderNumber),
      detail: `Store ${formatCents(item.storeAmount, item.currency)}${item.driverAmount > 0 ? ` + driver ${formatCents(item.driverAmount, item.currency)}` : ", no driver pay"}`,
      amount: formatCents(item.storeAmount + item.driverAmount, item.currency),
      /* Its own date never changes, so it can't tell whether the order is stuck; its payouts do. */
      status: SAVED_STATUSES[item.status] ?? "waiting",
      date: item.createdAt, error: null, attempts: 0,
    })),
    refunds: overview.refunds.map((item) => ({
      id: item.id, orderId: item.orderId, orderNumber: item.orderNumber,
      kind: "refund",
      title: item.scope === "partial" ? "Partial refund" : "Full refund",
      detail: sentenceLabel(item.reason),
      amount: formatCents(item.amount, item.currency),
      status: moneyStatus(item.status, item.updatedAt, now),
      date: item.updatedAt, error: item.lastError, attempts: 0,
    })),
  };
}

export function matchesMoneySearch(record: MoneyRecord, search: string): boolean {
  const query = search.trim().toLowerCase();
  return !query || [record.orderNumber ?? "", record.title, record.detail, record.amount].some((value) => value.toLowerCase().includes(query));
}
