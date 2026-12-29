import {onSchedule} from "firebase-functions/v2/scheduler";
import {runAll} from "../common/documentTasks";
import {deliverySyncService} from "../delivery/deliverySyncService";
import {carrierSyncService} from "../services/shipday/carrierSyncService";

/*
 * Copies active deliveries every minute, and approved drivers (on shift,
 * location, photo) every second minute, from Shipday. A delivery's new status
 * then notifies the customer through onOrderChange. Open order pages check
 * their own delivery sooner; see callable/refreshDelivery.ts.
 */
export const syncShipday = onSchedule(
  {
    schedule: "every 1 minutes",
    region: "us-central1",
    timeZone: "America/Chicago",
    timeoutSeconds: 120,
    secrets: ["SHIPDAY_API_KEY", "SHIPDAY_API_URL"],
  },
  ({scheduleTime}) => runAll([
    {name: "deliveries", run: () => deliverySyncService.syncActiveDeliveries()},
    {name: "delivery proof", run: () => deliverySyncService.retryMissingProofs()},
    ...(new Date(scheduleTime).getUTCMinutes() % 2 === 0
      ? [{name: "drivers", run: () => carrierSyncService.syncApprovedDrivers()}]
      : []),
  ]),
);
