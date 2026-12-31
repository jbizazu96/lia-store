import type {Order, OrderItem} from "@/types/order";

/** What the ticket in the bag says. It has no prices, address or phone number. */

export const TICKET_PAPERS = ["80mm", "58mm", "letter"] as const;
export type TicketPaper = typeof TICKET_PAPERS[number];

/* "LIA-1798746840000-7KQ2MX" is "7KQ2MX" when people say it out loud. */
export function shortOrderNumber(orderNumber: string): string {
  return orderNumber.trim().split("-").filter(Boolean).at(-1) ?? "";
}

/* "Sarah Miller" is "Sarah M.": enough to find the bag, not who lives where. */
export function ticketCustomerName(name: string | null | undefined): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  const [first, last] = [words[0], words.length > 1 ? words.at(-1) : undefined];
  if (!first) return "Customer";
  const initial = last && Array.from(last)[0].toLocaleUpperCase();
  return initial ? `${first} ${initial}.` : first;
}

/* Some browsers put narrow spaces in times, which receipt printers may not know. */
const plain = (text: string) => text.replace(/[\u2009\u202f]/g, " ");

export function ticketTime(order: Pick<Order, "fulfillmentTiming" | "scheduling">, now = new Date()): string {
  const {windowStart: start, windowEnd: end, timezone: timeZone} = order.scheduling ?? {};
  if (order.fulfillmentTiming !== "scheduled" || !start || !end) return "As soon as possible";
  const day = (date: Date) => new Intl.DateTimeFormat("en-US", {timeZone, weekday: "short", month: "short", day: "numeric"}).format(date);
  const hours = new Intl.DateTimeFormat("en-US", {timeZone, hour: "numeric", minute: "2-digit"}).formatRange(start, end);
  return plain(`${day(start) === day(now) ? "Today" : day(start)}, ${hours}`);
}

export function ticketPaidAt(date: Date): string {
  return plain(new Intl.DateTimeFormat("en-US", {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}).format(date));
}

export function ticketItemCount(items: Pick<OrderItem, "quantity">[]): string {
  const count = items.reduce((total, item) => total + (item.quantity || 1), 0);
  return `${count} ${count === 1 ? "item" : "items"} in total`;
}

export function ticketItemSize({size}: Pick<OrderItem, "size">): string {
  return size && size.value > 0 ? `${size.value} ${size.unit}` : "";
}
