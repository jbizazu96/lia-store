/*
 * The times a customer can choose for a scheduled order. The server checks
 * the chosen time again and refuses one that is full or no longer allowed.
 */
import type {FulfillmentType, ScheduledFulfillmentWindow} from "../types/fulfillment";
import type {Store} from "../types/store";
import {orderSchedule} from "../store/orderHours";
import {localParts} from "../utils/localTime";
import type {OrderDeliveryPolicy} from "./orderDeliveryPolicy";

export {dateKey, localParts} from "../utils/localTime";

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
/* The first order of the day still has to be made. */
const FIRST_ORDER_MINUTES = 30;
const MAXIMUM_SLOTS = 240;

export function storeTimezone(store: Pick<Store, "fulfillmentTimezone">): string {
  return store.fulfillmentTimezone || "America/Chicago";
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
  const week = orderSchedule(store.schedule, store.orderHours);

  for (
    let startTime = Math.ceil(earliest / intervalMs) * intervalMs;
    startTime <= latest && slots.length < MAXIMUM_SLOTS;
    startTime += intervalMs
  ) {
    const start = new Date(startTime);
    const end = new Date(startTime + intervalMs);
    const startLocal = localParts(start, timezone);
    const endLocal = localParts(end, timezone);
    const schedule = week.find((entry) => entry.day === startLocal.weekday);
    const opens = store.schedule?.find((entry) => entry.day === startLocal.weekday)?.open;

    if (
      !schedule ||
      !opens ||
      schedule.isClosed ||
      startLocal.day !== endLocal.day ||
      ((startLocal.hour * 60) + startLocal.minute) < Math.max(clockMinutes(schedule.open), clockMinutes(opens) + FIRST_ORDER_MINUTES) ||
      ((endLocal.hour * 60) + endLocal.minute) > clockMinutes(schedule.close)
    ) {
      continue;
    }

    slots.push({start: start.toISOString(), end: end.toISOString(), timezone});
  }

  return slots;
}
