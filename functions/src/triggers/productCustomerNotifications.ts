/*
|--------------------------------------------------------------------------
| Product Customer Notifications
|--------------------------------------------------------------------------
|
| - A new product is announced only after its front image is ready.
| - Sales are announced once for all their products; see services/storeSales.ts.
| - Notification markers are stored on the product document so repeated image
|   updates and function retries do not send duplicates.
|
*/

import { FieldValue, getFirestore } from "firebase-admin/firestore";

import { customerStoreEvents } from "../events/customerStoreEvents";
import type {Written} from "../common/documentTasks";

export async function productCustomerNotifications(event: Written<"productId">): Promise<void> {
  const afterSnapshot = event.data?.after;
  const beforeSnapshot = event.data?.before;

  if (!afterSnapshot?.exists) {
    return;
  }

  const productId = event.params.productId;
  const db = getFirestore("default");

  /*
   * Reserve a pending new-product announcement immediately at creation.
   * The same trigger will send it later when image processing marks the
   * product ready for customers.
   */
  if (!beforeSnapshot?.exists) {
    await afterSnapshot.ref.set({
      customerNotification: {
        newProductPending: true,
      },
    }, { merge: true });
    return;
  }

  const before = beforeSnapshot.data();
  const after = afterSnapshot.data();

  if (!before || !after) {
    return;
  }

  const storeId = typeof after.storeId === "string"
    ? after.storeId.trim()
    : "";
  const productName = typeof after.name === "string" && after.name.trim()
    ? after.name.trim()
    : "New product";

  if (!storeId) {
    console.error(`Product ${productId} has no store ID.`);
    return;
  }

  const storeSnapshot = await db.collection("stores").doc(storeId).get();
  const storeName = typeof storeSnapshot.data()?.name === "string"
    ? storeSnapshot.data()?.name
    : "your local store";
  const customerNotification = after.customerNotification as {
    newProductPending?: unknown;
    newProductImageId?: unknown;
  } | undefined;

  const primaryImageId = typeof after.primaryImageId === "string"
    ? after.primaryImageId
    : "ready";

  if (
    after.imageStatus !== "ready" ||
    customerNotification?.newProductPending !== true ||
    customerNotification.newProductImageId === primaryImageId
  ) {
    return;
  }

  /*
   * Reserve the notice before delivery. This prevents duplicate messages
   * when the Firestore trigger retries or receives a related image update.
   */
  await afterSnapshot.ref.set({
    customerNotification: {
      ...customerNotification,
      newProductPending: false,
      newProductImageId: primaryImageId,
      newProductSentAt: FieldValue.serverTimestamp(),
    },
  }, { merge: true });

  await customerStoreEvents.newProduct(storeId, productId, productName, storeName);
}
