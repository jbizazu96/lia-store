/*
 * "Free delivery on orders of $200 or more" promises an amount. This reads
 * it, in cents, so checkout can keep the promise. Null when there is none,
 * or more than one. The server has the same rule in
 * functions/src/common/promotionOffer.ts; a test compares them.
 */
const AMOUNT = "(?:\\$\\s?(\\d[\\d,]*(?:\\.\\d{1,2})?)|(\\d[\\d,]*(?:\\.\\d{1,2})?)\\s?(?:\\$|dollars?))";
const BEFORE = new RegExp(`\\b(?:from|over|above|least|minimum(?: of)?|spend|reach)\\s+${AMOUNT}`, "gi");
const AFTER = new RegExp(`${AMOUNT}\\s*(?:\\+|or (?:more|above|over|up)|and (?:up|above|more|over)|minimum)`, "gi");

export const LOWEST_FREE_DELIVERY_CENTS = 100;
export const HIGHEST_FREE_DELIVERY_CENTS = 100_000;

export function freeDeliveryAmount(words: string): number | null {
  if (!/\bfree\s+(?:delivery|shipping)|\bdelivery\s+(?:is\s+)?free\b/i.test(words)) return null;
  const amounts = new Set([BEFORE, AFTER].flatMap((pattern) => [...words.matchAll(pattern)]
    .map(([, first, second]) => Math.round(Number((first ?? second).replace(/,/g, "")) * 100))));
  const [cents] = amounts;
  return amounts.size === 1 && cents >= LOWEST_FREE_DELIVERY_CENTS && cents <= HIGHEST_FREE_DELIVERY_CENTS ? cents : null;
}
