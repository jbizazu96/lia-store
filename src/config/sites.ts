/*
 * Customers, stores, drivers and the admin have their own addresses; the
 * website at www only presents LIA. All are one project: the pages stay in
 * src/app, and src/proxy.ts decides where each is shown. Pages of the admin,
 * stores and drivers are shown without /admin, /store or /driver in the
 * address. On a computer: http://store.localhost:3000.
 */
export type WorkspaceSite = "admin" | "store" | "driver";
export type LiaSite = WorkspaceSite | "customer";

const DOMAIN = "liamarketplace.com";
const SITES: readonly LiaSite[] = ["admin", "store", "driver", "customer"];

/** The store owner's pages. Any other /store/... is a store seen by customers. */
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
export function siteOfHost(host: string | null | undefined): LiaSite | null {
  const name = host?.toLowerCase().split(".")[0];
  return SITES.find((site) => site === name) ?? null;
}

/** The full address of a page of one of these sites, opened from anywhere. */
export function siteUrl(site: LiaSite, from: Address, path = "/"): string {
  return `${isThisComputer(from) ? `http://${site}.localhost${from.port && `:${from.port}`}` : `https://${site}.${DOMAIN}`}${path}`;
}

/** The full address of a page of the website, opened from another site. */
export function websiteUrl(from: Address, path = "/"): string {
  return `${isThisComputer(from) ? `http://localhost${from.port && `:${from.port}`}` : `https://www.${DOMAIN}`}${path}`;
}

/** "/admin/orders?status=x" is "/orders?status=x" on the admin site. Null for any other page. */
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
