import {onSchedule} from "firebase-functions/v2/scheduler";
import {runAll} from "../common/documentTasks";
import {sendStoreInventoryEmailDigest} from "../email/inventoryEmailDigest";
import {remindAdminDocumentExpirations, remindAdminDocumentReviews} from "../triggers/adminNotifications";
import {remindExpiringDriverDocuments} from "../triggers/driverNotifications";
import {remindOutOfStockProducts} from "./remindOutOfStockProducts";

/* The morning in Cedar Rapids. */
const DAILY_HOUR_UTC = 14;

/*
 * The reminders due at this hour. Three-hour reminders count their time in
 * UTC too, so a repeated run never sends the same one twice.
 */
export function remindersDue(hourUtc: number): (() => Promise<void>)[] {
  return [
    /* Reads LIA's own setting for the hours it may send. */
    sendStoreInventoryEmailDigest,
    ...(hourUtc % 3 === 0 ? [remindOutOfStockProducts, remindAdminDocumentReviews] : []),
    ...(hourUtc === DAILY_HOUR_UTC ? [remindExpiringDriverDocuments, remindAdminDocumentExpirations] : []),
  ];
}

export const hourlyReminders = onSchedule(
  {
    schedule: "0 * * * *",
    region: "us-central1",
    timeZone: "America/Chicago",
    timeoutSeconds: 300,
    retryCount: 3,
  },
  (event) => runAll(
    remindersDue(new Date(event.scheduleTime).getUTCHours()).map((run) => ({name: run.name, run})),
  ),
);
