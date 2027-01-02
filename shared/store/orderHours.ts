import {getStoreStatus, type ScheduleDay, type StoreStatus} from "./storeSchedule";

/*
 * When LIA takes orders from a store: the store's own hours, but starting a
 * little later and ending a little earlier. The administrator sets both, and
 * every store carries a copy. The server has the same rules in
 * functions/src/common/orderHours.ts; a test compares them.
 */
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
export function orderSchedule<Day extends ScheduleDay>(schedule: Day[] | undefined, hours: OrderHours = DEFAULT_ORDER_HOURS): Day[] {
  return (schedule ?? []).map((day) => {
    if (day.isClosed || !day.open || !day.close) return day;
    const open = toMinutes(day.open);
    const close = toMinutes(day.close);
    const start = open + hours.startAfterMinutes;
    const end = (close > open ? close : close + DAY) - hours.endBeforeMinutes;
    return end > start ? {...day, open: toTime(start), close: toTime(end)} : {...day, isClosed: true};
  });
}

interface StoreWithHours {
  schedule?: ScheduleDay[];
  isOpen: boolean;
  orderHours?: OrderHours;
  fulfillmentTimezone?: string;
}

/** Can this store be ordered from now? "Open" on a store's page means this. */
export function getOrderStatus({schedule, isOpen, orderHours, fulfillmentTimezone}: StoreWithHours, now = new Date()): StoreStatus {
  return getStoreStatus(orderSchedule(schedule, orderHours), isOpen, fulfillmentTimezone, now);
}
