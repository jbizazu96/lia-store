import {onSchedule} from "firebase-functions/v2/scheduler";
import {runAll} from "../common/documentTasks";
import {deliverySyncService} from "../delivery/deliverySyncService";
import {shipdayFulfillmentService} from "../orders/shipdayFulfillmentService";
import {carrierSyncService} from "../services/shipday/carrierSyncService";
import {runDueStoreSales} from "../services/storeSales";
import {endHomePromotions} from "./endHomePromotions";

/*
 * Copies active deliveries every minute, and approved drivers (on shift,
 * location, photo) every second minute, from Shipday. A delivery's new status
 * then notifies the customer through onOrderChange. Open order pages check
 * their own delivery sooner; see callable/refreshDelivery.ts.
 * It is LIA's only timer that runs every minute, so it also ends
 * promotions and looks after the sales of stores.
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
    {name: "orders waiting for Shipday", run: () => shipdayFulfillmentService.sendWaitingOrders()},
    {name: "delivery proof", run: () => deliverySyncService.retryMissingProofs()},
    {name: "ended promotions", run: () => endHomePromotions()},
    {name: "store sales", run: () => runDueStoreSales()},
    ...(new Date(scheduleTime).getUTCMinutes() % 2 === 0
      ? [{name: "drivers", run: () => carrierSyncService.syncApprovedDrivers()}]
      : []),
  ]),
);
