import * as admin from "firebase-admin";
import {getFirestore, Timestamp, type DocumentData} from "firebase-admin/firestore";
import {HttpsError, onCall, type CallableRequest} from "firebase-functions/v2/https";
import {requireAdminPermission} from "../admin/adminAuthorizationService";
import {deliverySyncService} from "../delivery/deliverySyncService";
import {requireStoreWorkspaceAccess} from "../services/store/storeAccessService";

if (admin.apps.length === 0) admin.initializeApp();
const db = getFirestore("default");

/* The same statuses as needsDeliveryChecks in shared/order/deliveryChecks.ts. */
const CHECKED_STATUSES = new Set(["ready_for_pickup", "out_for_delivery"]);

const PROOF_SEARCH_DAYS = 30;

/* Delivered by Shipday lately, but without a signature or photo in LIA. */
function lacksProof(order: DocumentData | undefined): boolean {
  if (order?.status !== "completed" || !order.shipday?.orderId || order.delivery?.proofOfDelivery) return false;
  const deliveredAt = order.shipday.lastUpdated;
  return deliveredAt instanceof Timestamp && Date.now() - deliveredAt.toMillis() < PROOF_SEARCH_DAYS * 86_400_000;
}

/* The customer who ordered, the order's store, or an admin who may see orders. */
async function requireOrderViewer(request: CallableRequest, uid: string, order: DocumentData | undefined): Promise<void> {
  if (order?.customer?.uid === uid) return;
  if ((await db.collection("admins").doc(uid).get()).exists) {
    await requireAdminPermission(request, "orders");
    if (order) return;
  } else if (order) {
    const {store} = await requireStoreWorkspaceAccess(uid, "orders", "read");
    if (order.store?.id === store.id) return;
  }
  throw new HttpsError("not-found", "The order could not be found.");
}

/*
 * An open order page calls this every 30 seconds during a delivery. It asks
 * Shipday for news at most once per 25 seconds per order, whoever is looking,
 * and answers with the order's status so a page knows when to load it again.
 * For a delivered order without proof, it looks for the proof once more.
 */
export const refreshDelivery = onCall(
  {region: "us-central1", secrets: ["SHIPDAY_API_KEY", "SHIPDAY_API_URL"]},
  async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to follow this order.");
    const orderId = (request.data as {orderId?: unknown} | null)?.orderId;
    if (typeof orderId !== "string" || !/^[\w-]{1,128}$/.test(orderId)) {
      throw new HttpsError("invalid-argument", "A valid order is required.");
    }

    const reference = db.collection("orders").doc(orderId);
    let order = (await reference.get()).data();
    await requireOrderViewer(request, request.auth.uid, order);

    try {
      if (order?.shipday?.active === true && CHECKED_STATUSES.has(order.status)) {
        if (await deliverySyncService.checkOrder(orderId)) order = (await reference.get()).data();
      } else if (lacksProof(order)) {
        await deliverySyncService.findMissingProof(orderId);
      }
    } catch (error) {
      /* The page still has the last known status; the next check tries again. */
      console.error("Unable to check the delivery with Shipday.", {orderId, error});
    }
    return {status: order?.status ?? null, deliveryStatus: order?.shipday?.status ?? null};
  },
);
