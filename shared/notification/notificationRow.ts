import {formatDateTime} from "../order/customerOrder";
import {formatRelativeTime} from "../utils/formatRelativeTime";

const RECENT_MS = 28 * 24 * 60 * 60_000;

/* "5 hours ago" while that still means something, then the day. */
export function notificationTime(createdAt: Date | null): string {
  if (!createdAt) return "";
  return Date.now() - createdAt.getTime() < RECENT_MS ? formatRelativeTime(createdAt) : formatDateTime(createdAt);
}

/* What a page is about, to find the store whose logo belongs beside it. Null for LIA's own pages. */
export function pageSubject(path: string): {kind: "store" | "product" | "order"; id: string} | null {
  const found = /^\/(store|product|orders)\/([\w-]+)/.exec(path);
  return found && {kind: found[1] === "orders" ? "order" : found[1] as "store" | "product", id: found[2]};
}
