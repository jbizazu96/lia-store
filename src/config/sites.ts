/*
 * The admin and the stores have their own addresses. They are the same
 * project as the website: the pages stay in src/app/admin and src/app/store,
 * and src/proxy.ts shows them there without /admin or /store in the address.
 * On a computer: http://admin.localhost:3000 and http://store.localhost:3000.
 */
export type WorkspaceSite = "admin" | "store";

const DOMAIN = "liamarketplace.com";
const WORKSPACE_SITES: readonly WorkspaceSite[] = ["admin", "store"];

/** The store owner's pages. Any other /store/... is a store seen by customers, on the website. */
export const STORE_WORKSPACE_PAGES: ReadonlySet<string> = new Set([
  "analytics", "dashboard", "earnings", "notifications", "onboarding",
  "pending-approval", "products", "promotions", "settings", "store-orders",
]);

/** Opens the store site's page to create an account. Use it in <a>: Link can't open another site. */
export const OPEN_STORE_LINK = "/register?as=store";

export interface Address {hostname: string; port: string}

function isThisComputer({hostname}: Address): boolean {
  return hostname === "127.0.0.1" || hostname === "localhost" || hostname.endsWith(".localhost");
}

/** Which of the separate sites a host is, or null for the website. */
export function siteOfHost(host: string | null | undefined): WorkspaceSite | null {
  const name = host?.toLowerCase().split(".")[0];
  return WORKSPACE_SITES.find((site) => site === name) ?? null;
}

/** The full address of a page of the admin or store site, opened from anywhere. */
export function siteUrl(site: WorkspaceSite, from: Address, path = "/"): string {
  return `${isThisComputer(from) ? `http://${site}.localhost${from.port && `:${from.port}`}` : `https://${site}.${DOMAIN}`}${path}`;
}

/** The full address of a page of the website, opened from another site. */
export function websiteUrl(from: Address, path = "/"): string {
  return `${isThisComputer(from) ? `http://localhost${from.port && `:${from.port}`}` : `https://www.${DOMAIN}`}${path}`;
}

/** "/admin/orders?status=x" is "/orders?status=x" on the admin site. Null for a page of the website. */
export function workspaceLink(link: string): {site: WorkspaceSite; path: string} | null {
  const [, name, rest = ""] = link.match(/^\/(admin|store)(?=[/?#]|$)(.*)$/) ?? [];
  if (!name) return null;
  const page = rest.match(/^\/+([^/?#]+)/)?.[1];
  if (name === "store" && page && !STORE_WORKSPACE_PAGES.has(page)) return null;
  /* One slash only: "//example.com" would lead to another website. */
  return {site: name as WorkspaceSite, path: `/${rest.replace(/^\/+/, "")}`};
}

/** For saved and server links, which start with /admin or /store. */
export function withoutSitePrefix(link: string): string {
  return workspaceLink(link)?.path ?? link;
}
