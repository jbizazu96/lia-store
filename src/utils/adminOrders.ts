import {ORDER_STATUS_CONFIG} from "@/config/orderStatus";
import type {AdminOrderListItem} from "@/types/adminWorkspace";

export type OrderStatusKey = keyof typeof ORDER_STATUS_CONFIG;

/** Delivery steps saved by older orders, shown as the step they belong to. */
const EARLIER_STATUSES: Record<string, OrderStatusKey> = {
  driver_assigned: "ready_for_pickup",
  picked_up: "out_for_delivery",
  delivered: "completed",
};

export const ORDER_ISSUES = [
  {value: "no_driver", label: "No driver yet"},
  {value: "delayed_pickup", label: "Late pickup"},
  {value: "shipday_failed", label: "Delivery failed"},
  {value: "cancelled", label: "Cancelled"},
] as const;

export function adminOrderStatus(status: string): OrderStatusKey {
  if (status in ORDER_STATUS_CONFIG) return status as OrderStatusKey;
  return EARLIER_STATUSES[status] ?? "pending";
}

/** Problems to act on. A cancelled order already says so in its status. */
export function openOrderIssues(order: Pick<AdminOrderListItem, "status" | "exceptions">): string[] {
  return order.exceptions
    .filter((issue) => issue !== "cancelled" || order.status !== "cancelled")
    .map((issue) => issue === "cancelled"
      ? "Delivery cancelled"
      : ORDER_ISSUES.find(({value}) => value === issue)?.label ?? sentenceLabel(issue));
}

/** Turns a saved value such as "in_review" into "In review". */
export function sentenceLabel(value: string): string {
  const words = value.replaceAll("_", " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Admin amounts arrive in cents. */
export function formatCents(amount: number, currency = "usd"): string {
  return new Intl.NumberFormat("en-US", {style: "currency", currency: currency.toUpperCase()}).format(amount / 100);
}

/** The time the customer chose, in the store's own time zone, or null for an order placed for now. */
export function scheduledWindowLabel(order: Pick<AdminOrderListItem, "fulfillmentTiming" | "scheduledWindowStart" | "scheduledWindowEnd" | "fulfillmentTimezone">): string | null {
  if (order.fulfillmentTiming !== "scheduled" || !order.scheduledWindowStart) return null;
  const timeZone = order.fulfillmentTimezone ?? undefined;
  const time = {timeZone, hour: "numeric", minute: "2-digit"} as const;
  const start = new Intl.DateTimeFormat("en-US", {...time, weekday: "short", month: "short", day: "numeric", ...(order.scheduledWindowEnd ? {} : {timeZoneName: "short"})})
    .format(new Date(order.scheduledWindowStart));
  if (!order.scheduledWindowEnd) return start;
  return `${start} – ${new Intl.DateTimeFormat("en-US", {...time, timeZoneName: "short"}).format(new Date(order.scheduledWindowEnd))}`;
}

export function matchesOrderSearch(order: AdminOrderListItem, search: string): boolean {
  const query = search.trim().toLowerCase();
  return !query || [order.orderNumber, order.id, order.storeName, order.customerName, order.driverName ?? ""]
    .some((value) => value.toLowerCase().includes(query));
}
