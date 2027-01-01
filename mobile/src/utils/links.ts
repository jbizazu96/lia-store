import type {Href} from "expo-router";

/* Website addresses that have another name here. */
const PAGES = new Map<string, Href>([
  ["/", "/"],
  ["/home", "/"],
  ["/search", "/search"],
  ["/cart", "/cart"],
  ["/orders", "/orders"],
  ["/notifications", "/notifications"],
  ["/profile", "/profile"],
  ["/help", "/support"],
  ["/contact-support", "/contact-support"],
]);

/*
 * The page a notification or promotion opens. Null for anything that isn't
 * a customer page, so a link can never lead out of the app.
 */
export function linkTarget(link: unknown, orderId?: unknown): Href | null {
  if (typeof orderId === "string" && /^[\w-]+$/.test(orderId)) return `/orders/${orderId}`;
  if (typeof link !== "string") return null;
  const chat = /^\/contact-support\?chat=([\w-]+)$/.exec(link.trim().replace(/^lia:\/\//, "/"));
  if (chat) return `/support-chat/${chat[1]}`;
  const path = link.trim().replace(/^lia:\/\//, "/").replace(/[?#].*$/, "").replace(/(.)\/$/, "$1");
  const page = PAGES.get(path);
  if (page) return page;
  return /^\/(orders|store|product)\/[\w-]+$/.test(path) ? path as Href : null;
}
