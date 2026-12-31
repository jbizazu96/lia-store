import {siteUrl, type Address} from "@/config/sites";

/** Where to download the app. Null hides the button: fill in only once the app can really be downloaded. */
export const APP_STORE_LINK: string | null = null;
export const GOOGLE_PLAY_LINK: string | null = null;

/**
 * The address in a ticket's QR code. Printed tickets keep it forever, so it
 * must always lead to src/app/o. It moves to LIA's app address later.
 */
export function orderCodeLink(orderId: string, from: Address): string {
  return siteUrl("customer", from, `/o/${encodeURIComponent(orderId)}`);
}

/** The stores to show for this device: its own, or both when we can't tell. */
export function appDownloads(
  userAgent: string,
  {apple, google}: {apple: string | null; google: string | null} = {apple: APP_STORE_LINK, google: GOOGLE_PLAY_LINK},
): {label: string; href: string}[] {
  const android = /android/i.test(userAgent);
  const iPhone = /iphone|ipad|ipod/i.test(userAgent);
  return [
    ...(apple && !android ? [{label: "Get the app on the App Store", href: apple}] : []),
    ...(google && !iPhone ? [{label: "Get the app on Google Play", href: google}] : []),
  ];
}
