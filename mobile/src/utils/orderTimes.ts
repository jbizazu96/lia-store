import {dateKey, localParts} from "@shared/delivery/fulfillmentSlots";
import type {ScheduledFulfillmentWindow} from "@shared/types/fulfillment";

const DAY_MS = 86_400_000;
const PARTS = [
  {title: "Morning", until: 12},
  {title: "Afternoon", until: 17},
  {title: "Evening", until: 24},
];

export interface OrderDay {
  key: string;
  /* "Today", "Tomorrow" or the weekday. */
  name: string;
  /* Such as "Dec 30". */
  date: string;
  /* The day's times, without the parts of the day that have none. */
  parts: {title: string; slots: ScheduledFulfillmentWindow[]}[];
}

/* The days a customer can choose, each with its times. All in the store's local time. */
export function orderDays(slots: ScheduledFulfillmentWindow[], timezone: string, now: number): OrderDay[] {
  const byDay = new Map<string, ScheduledFulfillmentWindow[]>();
  slots.forEach((slot) => {
    const key = dateKey(new Date(slot.start), timezone);
    byDay.set(key, [...(byDay.get(key) ?? []), slot]);
  });
  const monthDay = new Intl.DateTimeFormat("en-US", {timeZone: timezone, month: "short", day: "numeric"});
  const today = dateKey(new Date(now), timezone);
  const tomorrow = dateKey(new Date(now + DAY_MS), timezone);
  return [...byDay].map(([key, daySlots]) => {
    const start = new Date(daySlots[0].start);
    const hour = (slot: ScheduledFulfillmentWindow) => localParts(new Date(slot.start), timezone).hour;
    return {
      key,
      name: key === today ? "Today" : key === tomorrow ? "Tomorrow" : localParts(start, timezone).weekday,
      date: monthDay.format(start),
      parts: PARTS
        .map(({title, until}, index) => ({
          title,
          slots: daySlots.filter((slot) => hour(slot) < until && hour(slot) >= (PARTS[index - 1]?.until ?? 0)),
        }))
        .filter((part) => part.slots.length > 0),
    };
  });
}

/* "2:00 – 2:30 PM", or "11:30 AM – 12:00 PM" when it crosses noon. */
export function slotTime(slot: ScheduledFulfillmentWindow, timezone: string): string {
  const time = new Intl.DateTimeFormat("en-US", {timeZone: timezone, hour: "numeric", minute: "2-digit"});
  /* Some phones put a special space before AM and PM. */
  const [start, startHalf] = time.format(new Date(slot.start)).split(/\s/);
  const [end, endHalf] = time.format(new Date(slot.end)).split(/\s/);
  return `${start}${startHalf === endHalf ? "" : ` ${startHalf}`} – ${end} ${endHalf}`;
}

/* "Wed, Dec 30 · 2:00 – 2:30 PM" */
export function slotName(slot: ScheduledFulfillmentWindow, timezone: string): string {
  const day = new Intl.DateTimeFormat("en-US", {timeZone: timezone, weekday: "short", month: "short", day: "numeric"});
  return `${day.format(new Date(slot.start))} · ${slotTime(slot, timezone)}`;
}
