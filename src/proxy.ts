import {NextResponse, type NextRequest} from "next/server";
import {adminSiteUrl, isAdminHost, isAdminPath, websiteUrl, withoutAdminPrefix} from "@/config/adminSite";

/* Pages of the website that the admin links to. */
const WEBSITE_PAGE = /^\/legal(\/|$)/;

/*
 * Gives the admin its own address. This only decides which page is shown:
 * AdminGuard and every admin function check who is asking.
 */
export function proxy(request: NextRequest) {
  const {pathname, search} = request.nextUrl;
  const host = request.headers.get("host") ?? "";
  const [hostname, port = ""] = host.split(":");
  const from = {hostname, port};
  /* A preview or another computer also ends up on the real admin site. */
  const toAdmin = (path: string) => NextResponse.redirect(adminSiteUrl(from, path), 307);

  /* Links in older emails and notifications. */
  if (isAdminPath(pathname)) return toAdmin(withoutAdminPrefix(pathname) + search);
  if (!isAdminHost(host)) return pathname === "/admin-login" ? toAdmin("/login") : NextResponse.next();

  if (WEBSITE_PAGE.test(pathname)) return NextResponse.redirect(websiteUrl(from, pathname + search), 307);
  /* Where a notification without a link leads. */
  if (pathname === "/home") return toAdmin("/");
  if (pathname.startsWith("/api/")) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/login" ? "/admin-login" : pathname === "/" ? "/admin" : `/admin${pathname}`;
  const response = NextResponse.rewrite(url);
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  /* Not Next's own files, nor pictures and workers, which are the same on both. */
  matcher: ["/manifest.webmanifest", "/((?!_next/|.*\\.).*)"],
};
