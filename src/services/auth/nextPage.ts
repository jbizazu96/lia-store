/*
 * Someone who has to sign in comes back to the page they were on. The page is
 * in the address, as /login?next=/store/abc, and may only be one of this site.
 */
export function signInLink(page = window.location.pathname + window.location.search): string {
  return page === "/home" ? "/login" : `/login?next=${encodeURIComponent(page)}`;
}

/** The page to open after signing in: the one asked for, or the site's first page. */
export function pageAfterSignIn({origin, search}: {origin: string; search: string} = window.location, first = "/home"): string {
  const next = new URLSearchParams(search).get("next") ?? "";
  if (!next.startsWith("/") || !URL.canParse(next, origin)) return first;
  const page = new URL(next, origin);
  return page.origin === origin && page.pathname !== "/login" ? page.pathname + page.search : first;
}
