import {siteOfHost, siteUrl, type WorkspaceSite} from "@/config/sites";

/*
 * Links in account emails open on the website. A cookie shared by the LIA
 * sites remembers for a day where this person signs in, so that the website
 * can send them back there. It holds only the name of that site.
 */
const COOKIE = "lia_sign_in";

export function rememberSignInSite(site: WorkspaceSite | null = siteOfHost(window.location.host)): void {
  const shared = window.location.hostname.endsWith("liamarketplace.com") ? "; Domain=liamarketplace.com; Secure" : "";
  document.cookie = `${COOKIE}=${site ?? ""}; Path=/; Max-Age=${site ? 86_400 : 0}; SameSite=Lax${shared}`;
}

/** Opens the sign-in page of the site this person uses. */
export function openSignIn(router: {push: (href: string) => void}): void {
  const site = siteOfHost(document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`))?.[1]);
  if (site) window.location.assign(siteUrl(site, window.location, "/login"));
  else router.push("/login");
}
