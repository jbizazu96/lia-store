import {onSchedule} from "firebase-functions/v2/scheduler";
import {runAll} from "../common/documentTasks";
import {deliverySyncService} from "../delivery/deliverySyncService";
import {carrierSyncService} from "../services/shipday/carrierSyncService";

/*
 * Copies active deliveries and approved drivers (on shift, location, photo)
 * from Shipday. A delivery's new status then notifies the customer through
 * onOrderChange.
 */
export const syncShipday = onSchedule(
  {
    schedule: "every 2 minutes",
    region: "us-central1",
    timeZone: "America/Chicago",
    timeoutSeconds: 120,
    secrets: ["SHIPDAY_API_KEY", "SHIPDAY_API_URL"],
  },
  () => runAll([
    {name: "deliveries", run: () => deliverySyncService.syncActiveDeliveries()},
    {name: "drivers", run: () => carrierSyncService.syncApprovedDrivers()},
  ]),
);
