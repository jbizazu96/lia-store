import {NextResponse, type NextRequest} from "next/server";
import {siteOfHost, siteUrl, STORE_WORKSPACE_PAGES, websiteUrl, workspaceLink, type WorkspaceSite} from "@/config/sites";

/* Pages of the website that the other sites link to. */
const WEBSITE_PAGE = /^\/(legal|store)(\/|$)/;
/* Pages that only the other sites show, under a shorter address. */
const ACCOUNT_PAGES: Record<string, {site: WorkspaceSite; path: string}> = {
  "/admin-login": {site: "admin", path: "/login"},
  "/store-login": {site: "store", path: "/login"},
  "/store-register": {site: "store", path: "/register"},
};

/*
 * Gives the admin and the stores their own addresses. This only decides which
 * page is shown: the guards and every server function check who is asking.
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

  /* Links in emails, notifications and from Stripe start with /admin or /store. */
  const link = workspaceLink(pathname);
  if (link) return go(siteUrl(link.site, from, link.path + search));

  const site = siteOfHost(host);
  if (!site) {
    const page = ACCOUNT_PAGES[pathname];
    if (page) return go(siteUrl(page.site, from, page.path));
    /* OPEN_STORE_LINK, also in older links. */
    if (pathname === "/register" && request.nextUrl.searchParams.get("as") === "store") return go(siteUrl("store", from, "/register"));
    return NextResponse.next();
  }

  if (WEBSITE_PAGE.test(pathname)) return goToWebsite(pathname + search);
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
  if (site === "store" && pathname === "/register") return "/store-register";
  /* In the project, any other /store/... is a store seen by customers. */
  const isStorePage = pathname === "/manifest.webmanifest" || STORE_WORKSPACE_PAGES.has(pathname.split("/")[1]);
  return site === "store" && !isStorePage ? "/not-found" : `/${site}${pathname}`;
}

export const config = {
  /* Not Next's own files, nor pictures and workers, which are the same everywhere. */
  matcher: ["/manifest.webmanifest", "/((?!_next/|.*\\.).*)"],
};
