/*
 * The admin has its own address. It is the same project as the website: the
 * pages stay in src/app/admin, and src/proxy.ts shows them there without
 * /admin in the address. On a computer it is http://admin.localhost:3000.
 */
const ADMIN_ORIGIN = "https://admin.liamarketplace.com";
const WEBSITE_ORIGIN = "https://www.liamarketplace.com";

interface Address {hostname: string; port: string}

function isThisComputer({hostname}: Address): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "admin.localhost";
}

export function isAdminHost(host: string | null | undefined): boolean {
  return Boolean(host?.toLowerCase().startsWith("admin."));
}

/** The full address of an admin page, opened from anywhere on the website. */
export function adminSiteUrl(from: Address, path = "/"): string {
  return `${isThisComputer(from) ? `http://admin.localhost${from.port && `:${from.port}`}` : ADMIN_ORIGIN}${path}`;
}

/** The full address of a page of the website, opened from the admin. */
export function websiteUrl(from: Address, path = "/"): string {
  return `${isThisComputer(from) ? `http://localhost${from.port && `:${from.port}`}` : WEBSITE_ORIGIN}${path}`;
}

export function isAdminPath(path: string): boolean {
  return /^\/admin(?=[/?#]|$)/.test(path);
}

/** "/admin/orders?status=x" is "/orders?status=x" on the admin site. */
export function withoutAdminPrefix(path: string): string {
  if (!isAdminPath(path)) return path;
  const rest = path.slice("/admin".length);
  /* One slash only: "//example.com" would lead to another website. */
  return `/${rest.replace(/^\/+/, "")}`;
}
