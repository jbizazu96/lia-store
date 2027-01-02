/* LIA's hours at a store. The same rules as shared/store/orderHours.ts; a test compares them. */

export interface ScheduleDay {
  day: string;
  open: string;
  close: string;
  isClosed: boolean;
}

export interface OrderHours {
  startAfterMinutes: number;
  endBeforeMinutes: number;
}

export const DEFAULT_ORDER_HOURS: OrderHours = {startAfterMinutes: 0, endBeforeMinutes: 30};
export const MAXIMUM_ORDER_HOURS_MINUTES = 180;

const DAY = 24 * 60;

export function readOrderHours(value: unknown): OrderHours {
  const saved = (value && typeof value === "object" ? value : {}) as Partial<Record<keyof OrderHours, unknown>>;
  const minutes = (key: keyof OrderHours) => {
    const number = saved[key];
    return typeof number === "number" && Number.isInteger(number) && number >= 0 && number <= MAXIMUM_ORDER_HOURS_MINUTES
      ? number
      : DEFAULT_ORDER_HOURS[key];
  };
  return {startAfterMinutes: minutes("startAfterMinutes"), endBeforeMinutes: minutes("endBeforeMinutes")};
}

const toMinutes = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};
const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/* The store's week, with LIA's hours. A day too short for LIA is closed. */
export function orderSchedule(schedule: ScheduleDay[] | undefined, hours: OrderHours = DEFAULT_ORDER_HOURS): ScheduleDay[] {
  return (schedule ?? []).map((day) => {
    if (day.isClosed || !day.open || !day.close) return day;
    const open = toMinutes(day.open);
    const close = toMinutes(day.close);
    const start = open + hours.startAfterMinutes;
    const end = (close > open ? close : close + DAY) - hours.endBeforeMinutes;
    return end > start ? {...day, open: toTime(start), close: toTime(end)} : {...day, isClosed: true};
  });
}

/* Without a saved week there is nothing to check. `minutes` is the time of day at the store. */
export function takesOrders(schedule: ScheduleDay[], hours: OrderHours, day: string, minutes: number): boolean {
  if (schedule.length === 0) return true;
  const today = orderSchedule(schedule, hours).find((entry) => entry.day === day);
  if (!today || today.isClosed) return false;
  const open = toMinutes(today.open);
  const close = toMinutes(today.close);
  return close > open ? minutes >= open && minutes < close : minutes >= open || minutes < close;
}
