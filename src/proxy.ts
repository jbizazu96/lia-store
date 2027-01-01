import {NextResponse, type NextRequest} from "next/server";
import {siteOfHost, siteUrl, STORE_WORKSPACE_PAGES, websiteUrl, workspaceLink, type LiaSite, type WorkspaceSite} from "@/config/sites";

/* Pages for customers. A /store/... that isn't a store owner's page is a store. */
const CUSTOMER_PAGE = /^\/(home|search|store|product|cart|checkout|orders|notifications|profile|help|contact-support|login|register|o)(\/|$)/;
/* Stores and drivers create their own accounts; the master admin adds administrators. */
const SITES_WITH_SIGN_UP: readonly LiaSite[] = ["store", "driver"];

/*
 * Gives customers, stores, drivers and the admin their own addresses. This only decides
 * which page is shown: the guards and every server function check who is asking.
 */
export function proxy(request: NextRequest) {
  const {pathname, search} = request.nextUrl;
  const host = request.headers.get("host") ?? "";
  const [hostname, port = ""] = host.split(":");
  const from = {hostname, port};
  /* Temporary, so that browsers don't remember it. */
  const go = (address: string) => NextResponse.redirect(address, 307);
  /* On this computer Next.js drops "localhost" from the address, which would lead back here. */
  const goToWebsite = (path: string) => go(websiteUrl(from, path).replace("//localhost", "//www.localhost"));

  /* Links in emails, notifications and from Stripe start with /admin, /store or /driver. */
  const link = workspaceLink(pathname);
  if (link) return go(siteUrl(link.site, from, link.path + search));

  const site = siteOfHost(host);
  if (!site || site === "customer") {
    /* The project's own names for the pages under /login and /register there. */
    const [, owner, page] = pathname.match(/^\/(\w+)-(login|register)$/) ?? [];
    const ownSite = siteOfHost(owner);
    if (ownSite) return go(siteUrl(ownSite, from, `/${page}`));
    /* OPEN_STORE_LINK and DRIVE_LINK, also in older links. */
    const joining = pathname === "/register" ? siteOfHost(request.nextUrl.searchParams.get("as")) : null;
    if (joining && SITES_WITH_SIGN_UP.includes(joining)) return go(siteUrl(joining, from, "/register"));
    /* The customer site also shows the public pages, such as the legal ones, but not the website's first page. */
    if (site) return pathname === "/" ? go(siteUrl(site, from, `/home${search}`)) : NextResponse.next();
    return CUSTOMER_PAGE.test(pathname) ? go(siteUrl("customer", from, pathname + search)) : NextResponse.next();
  }

  if (pathname.startsWith("/store/")) return go(siteUrl("customer", from, pathname + search));
  if (/^\/legal(\/|$)/.test(pathname)) return goToWebsite(pathname + search);
  /* Where a notification without a link leads. */
  if (pathname === "/home") return go(siteUrl(site, from));
  if (pathname.startsWith("/api/")) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = pageOn(site, pathname);
  const response = NextResponse.rewrite(url);
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

function pageOn(site: WorkspaceSite, pathname: string): string {
  if (pathname === "/") return `/${site}`;
  if (pathname === "/login") return `/${site}-login`;
  if (pathname === "/register" && SITES_WITH_SIGN_UP.includes(site)) return `/${site}-register`;
  /* In the project, any other /store/... is a store seen by customers. */
  const isStorePage = pathname === "/manifest.webmanifest" || STORE_WORKSPACE_PAGES.has(pathname.split("/")[1]);
  return site === "store" && !isStorePage ? "/not-found" : `/${site}${pathname}`;
}

export const config = {
  /* Not Next's own files, nor pictures and workers, which are the same everywhere. */
  matcher: ["/manifest.webmanifest", "/((?!_next/|.*\\.).*)"],
};
