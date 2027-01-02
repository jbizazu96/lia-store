export const TIP_CHOICES_CENTS = [250, 300, 400];
export const DEFAULT_TIP_CENTS = 300;
/* The server's limit. */
const MAX_TIP_CENTS = 50_000;

/* A typed tip such as "5" or "5.25" in cents; null when it can't be used. */
export function parseTip(text: string): number | null {
  const typed = text.trim().replace(/^\$/, "");
  if (typed === "") return 0;
  if (!/^\d+(\.\d{0,2})?$|^\.\d{1,2}$/.test(typed)) return null;
  const cents = Math.round(Number(typed) * 100);
  return cents <= MAX_TIP_CENTS ? cents : null;
}
