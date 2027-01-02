const ADDRESS = /^https?:\/\/(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?::\d{1,5})?(?:[/?#][^\s<>"'`\\]*)?$/i;
const MAXIMUM_LENGTH = 200;

/*
 * A store's own website as it is saved, with https:// when it was left out.
 * Empty when there is none, null when it isn't a web address. The server has
 * a copy in functions/src/common/website.ts; a test compares them.
 */
export function readWebsite(value: unknown): string | null {
  const typed = typeof value === "string" ? value.trim() : "";
  if (!typed) return "";
  const address = /^[a-z][a-z0-9+.-]*:\/\//i.test(typed) ? typed : `https://${typed}`;
  return address.length <= MAXIMUM_LENGTH && ADDRESS.test(address) ? address : null;
}

/** "www.example.com", without what nobody reads. */
export const websiteName = (address: string): string => address.replace(/^https?:\/\//i, "").replace(/\/$/, "");
