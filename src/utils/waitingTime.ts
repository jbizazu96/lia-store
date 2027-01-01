const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** After this long, a request is shown as late. */
const LATE_MS = 3 * DAY;

const some = (amount: number, word: string) => `${amount} ${word}${amount === 1 ? "" : "s"}`;

/** How long ago something was, such as "25 min", "3 hours" or "2 days". Null without a date. */
export function timeSince(date: string | null, now = new Date()): string | null {
  const passed = date ? now.getTime() - new Date(date).getTime() : NaN;
  if (Number.isNaN(passed)) return null;
  if (passed < MINUTE) return "less than a minute";
  if (passed < HOUR) return `${Math.floor(passed / MINUTE)} min`;
  return passed < DAY ? some(Math.floor(passed / HOUR), "hour") : some(Math.floor(passed / DAY), "day");
}

export function isLate(date: string | null, now = new Date()): boolean {
  return date !== null && now.getTime() - new Date(date).getTime() >= LATE_MS;
}
