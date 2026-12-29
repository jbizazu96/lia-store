/*
 * The times a customer can choose for a scheduled order. The server checks
 * the chosen time again and refuses one that is full or no longer allowed.
 */
import type {FulfillmentType, ScheduledFulfillmentWindow} from "../types/fulfillment";
import type {Store} from "../types/store";
import type {OrderDeliveryPolicy} from "./orderDeliveryPolicy";

interface LocalDateParts {
  weekday: string;
  year: string;
  month: string;
  day: string;
  hour: number;
  minute: number;
}

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const STORE_OPENING_BUFFER_MINUTES = 30;
const STORE_CLOSING_BUFFER_MINUTES = 30;
const MAXIMUM_SLOTS = 240;

/* Creating a formatter is slow, and slots need hundreds of answers. */
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timezone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timezone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      weekday: "long",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(timezone, formatter);
  }
  return formatter;
}

export function storeTimezone(store: Pick<Store, "fulfillmentTimezone">): string {
  return store.fulfillmentTimezone || "America/Chicago";
}

export function localParts(date: Date, timezone: string): LocalDateParts {
  const values = Object.fromEntries(
    formatterFor(timezone).formatToParts(date).map((part) => [part.type, part.value]),
  );
  return {
    weekday: values.weekday,
    year: values.year,
    month: values.month,
    day: values.day,
    hour: Number(values.hour),
    minute: Number(values.minute),
  };
}

export function dateKey(date: Date, timezone: string): string {
  const parts = localParts(date, timezone);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function clockMinutes(value: string): number {
  const [hour, minute] = value.split(":").map(Number);
  return (hour * 60) + minute;
}

/* Scheduling must be on for LIA and for the store. */
export function isSchedulingEnabled(store: Store, policy: OrderDeliveryPolicy, type: FulfillmentType): boolean {
  return Boolean(type === "pickup"
    ? policy.scheduling.pickupEnabled && store.scheduledPickupEnabled
    : policy.scheduling.deliveryEnabled && store.scheduledDeliveryEnabled);
}

export function fulfillmentSlots(
  store: Store,
  policy: OrderDeliveryPolicy,
  type: FulfillmentType,
  referenceTime: number,
): ScheduledFulfillmentWindow[] {
  const timezone = storeTimezone(store);
  const preparationMinutes = type === "pickup"
    ? store.pickupPreparationMinutes ?? policy.defaultPreparationMinutes
    : policy.defaultPreparationMinutes;
  const intervalMs = policy.scheduling.slotIntervalMinutes * MINUTE_MS;
  const earliest = referenceTime + (preparationMinutes * MINUTE_MS);
  const latest = referenceTime + (policy.scheduling.maximumDaysAhead * DAY_MS);
  const slots: ScheduledFulfillmentWindow[] = [];

  for (
    let startTime = Math.ceil(earliest / intervalMs) * intervalMs;
    startTime <= latest && slots.length < MAXIMUM_SLOTS;
    startTime += intervalMs
  ) {
    const start = new Date(startTime);
    const end = new Date(startTime + intervalMs);
    const startLocal = localParts(start, timezone);
    const endLocal = localParts(end, timezone);
    const schedule = store.schedule?.find((entry) => entry.day === startLocal.weekday);

    if (
      !schedule ||
      schedule.isClosed ||
      startLocal.day !== endLocal.day ||
      ((startLocal.hour * 60) + startLocal.minute) < clockMinutes(schedule.open) + STORE_OPENING_BUFFER_MINUTES ||
      ((endLocal.hour * 60) + endLocal.minute) > clockMinutes(schedule.close) - STORE_CLOSING_BUFFER_MINUTES
    ) {
      continue;
    }

    slots.push({start: start.toISOString(), end: end.toISOString(), timezone});
  }

  return slots;
}
