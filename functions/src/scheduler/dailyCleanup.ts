import * as admin from "firebase-admin";
import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {onSchedule} from "firebase-functions/v2/scheduler";
import {cleanupResolvedSupportRequests} from "../callable/adminOperations";
import {runAll} from "../common/documentTasks";
import {cleanupEmailJobs} from "../email/resendEmailDelivery";
import {cleanupUserNotifications} from "./cleanupUserNotifications";

if (admin.apps.length === 0) admin.initializeApp();

/* Records with an expiresAt that nothing reads once it has passed. */
const EXPIRING_COLLECTIONS = ["carts", "clientErrorReports", "customerPickupCodes", "deliveryChecks", "deliveryRouteCache"];
const PAGE_SIZE = 450;
const MAXIMUM_PER_COLLECTION = 5_000;

export async function deleteExpired(collection: string): Promise<void> {
  const db = getFirestore("default");
  let deleted = 0;
  let size = PAGE_SIZE;
  while (size === PAGE_SIZE && deleted < MAXIMUM_PER_COLLECTION) {
    const expired = await db.collection(collection)
      .where("expiresAt", "<=", Timestamp.now())
      .limit(PAGE_SIZE)
      .get();
    size = expired.size;
    if (size === 0) break;
    const batch = db.batch();
    expired.docs.forEach((document) => batch.delete(document.ref));
    await batch.commit();
    deleted += size;
  }
  console.info("Expired records deleted.", {collection, deleted});
}

export const dailyCleanup = onSchedule(
  {
    schedule: "every day 03:20",
    region: "us-central1",
    timeZone: "America/Chicago",
    timeoutSeconds: 300,
    retryCount: 1,
  },
  () => runAll([
    ...EXPIRING_COLLECTIONS.map((collection) => ({name: collection, run: () => deleteExpired(collection)})),
    {name: "notifications", run: cleanupUserNotifications},
    {name: "email jobs", run: cleanupEmailJobs},
    {name: "support requests", run: cleanupResolvedSupportRequests},
  ]),
);
