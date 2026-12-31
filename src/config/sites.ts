/*
 * The admin, stores and drivers have their own addresses. They are the same
 * project as the website: the pages stay in src/app/admin, src/app/store and
 * src/app/driver, and src/proxy.ts shows them there without /admin, /store or
 * /driver in the address. On a computer: http://store.localhost:3000.
 */
export type WorkspaceSite = "admin" | "store" | "driver";

const DOMAIN = "liamarketplace.com";
const WORKSPACE_SITES: readonly WorkspaceSite[] = ["admin", "store", "driver"];

/** The store owner's pages. Any other /store/... is a store seen by customers, on the website. */
export const STORE_WORKSPACE_PAGES: ReadonlySet<string> = new Set([
  "analytics", "dashboard", "earnings", "notifications", "onboarding",
  "pending-approval", "products", "promotions", "settings", "store-orders",
]);

/** These open the other site's page to create an account. Use them in <a>: Link can't open another site. */
export const OPEN_STORE_LINK = "/register?as=store";
export const DRIVE_LINK = "/register?as=driver";

export interface Address {hostname: string; port: string}

function isThisComputer({hostname}: Address): boolean {
  return hostname === "127.0.0.1" || hostname === "localhost" || hostname.endsWith(".localhost");
}

/** Which of the separate sites a host is, or null for the website. */
export function siteOfHost(host: string | null | undefined): WorkspaceSite | null {
  const name = host?.toLowerCase().split(".")[0];
  return WORKSPACE_SITES.find((site) => site === name) ?? null;
}

/** The full address of a page of the admin, store or driver site, opened from anywhere. */
export function siteUrl(site: WorkspaceSite, from: Address, path = "/"): string {
  return `${isThisComputer(from) ? `http://${site}.localhost${from.port && `:${from.port}`}` : `https://${site}.${DOMAIN}`}${path}`;
}

/** The full address of a page of the website, opened from another site. */
export function websiteUrl(from: Address, path = "/"): string {
  return `${isThisComputer(from) ? `http://localhost${from.port && `:${from.port}`}` : `https://www.${DOMAIN}`}${path}`;
}

/** "/admin/orders?status=x" is "/orders?status=x" on the admin site. Null for a page of the website. */
export function workspaceLink(link: string): {site: WorkspaceSite; path: string} | null {
  const [, name, rest = ""] = link.match(/^\/(admin|store|driver)(?=[/?#]|$)(.*)$/) ?? [];
  if (!name) return null;
  const page = rest.match(/^\/+([^/?#]+)/)?.[1];
  if (name === "store" && page && !STORE_WORKSPACE_PAGES.has(page)) return null;
  /* One slash only: "//example.com" would lead to another website. */
  return {site: name as WorkspaceSite, path: `/${rest.replace(/^\/+/, "")}`};
}

/** For saved and server links, which start with /admin, /store or /driver. */
export function withoutSitePrefix(link: string): string {
  return workspaceLink(link)?.path ?? link;
}
