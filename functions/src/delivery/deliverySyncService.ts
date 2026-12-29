/*
|--------------------------------------------------------------------------
| Delivery Sync Service
|--------------------------------------------------------------------------
|
| PURPOSE
| -------
| Keeps LIA synchronized with external delivery providers.
|
| During development, LIA polls Shipday for delivery updates.
|
| Later, the same synchronization layer can receive updates from:
|
| • Shipday webhooks
| • Uber Direct
| • DoorDash Drive
| • Roadie
|
| The rest of the application does not need to know which provider
| supplied the update.
|
*/

import {
  FieldValue,
  getFirestore,
  Timestamp,
} from "firebase-admin/firestore";

import {
  mapShipdayStatus,
} from "../mappers/shipdayStatusMapper";

import {
  shipdayService,
} from "../services/shipdayService";
import {copyDeliveryProof, shipdayProofUrls, type ShipdayProof} from "./deliveryProof";
import {isAccountDeletionRestricted} from "../accountDeletion/accountDeletionAccessService";


/*
|--------------------------------------------------------------------------
| Shipday Order Shape
|--------------------------------------------------------------------------
|
| Shipday is an external API, so getOrderDetails() returns unknown.
|
| This interface describes only the fields this synchronization service
| currently needs.
|
*/

interface ShipdayAssignedCarrier {
  id: number;

  name?: string | null;

  email?: string | null;
}

interface ShipdayOrderDetails {
  assignedCarrier?: ShipdayAssignedCarrier | null;

  assignedCarrierId?: number | null;

  orderStatus: {
    orderState: string;
  };

  proofOfDelivery?: ShipdayProof | null;

  [key: string]: unknown;
}

/* Just under the 30 seconds between a page's checks, so none is lost to timing. */
const MINIMUM_CHECK_INTERVAL_MS = 25_000;
const CHECK_RECORD_LIFETIME_MS = 24 * 60 * 60 * 1000;
/* Firestore's code when a record changed after we read it. */
const CHANGED_SINCE_READ = 9;

/*
 * Minutes to wait before looking again for proof that was missing or failed
 * at delivery: the driver's app can upload it a little later.
 */
const PROOF_RETRY_MINUTES = [1, 5, 30, 360];
const PROOF_RETRIES_PER_RUN = 50;

/*
|--------------------------------------------------------------------------
| Shipday Response Guard
|--------------------------------------------------------------------------
*/

function isShipdayOrderDetails(
  value: unknown
): value is ShipdayOrderDetails {
  if (
    typeof value !== "object" ||
    value === null
  ) {
    return false;
  }

  const candidate =
    value as {
      orderStatus?: unknown;
    };

  if (
    typeof candidate.orderStatus !==
      "object" ||
    candidate.orderStatus === null
  ) {
    return false;
  }

  const orderStatus =
    candidate.orderStatus as {
      orderState?: unknown;
    };

  return (
    typeof orderStatus.orderState ===
      "string" &&
    Boolean(
      orderStatus.orderState.trim()
    )
  );
}

/*
|--------------------------------------------------------------------------
| Assigned Carrier Helpers
|--------------------------------------------------------------------------
*/

function getAssignedCarrierId(
  order: ShipdayOrderDetails
): number | null {
  const nestedCarrierId =
    order.assignedCarrier?.id;

  if (
    typeof nestedCarrierId === "number" &&
    Number.isSafeInteger(nestedCarrierId) &&
    nestedCarrierId > 0
  ) {
    return nestedCarrierId;
  }

  if (
    typeof order.assignedCarrierId === "number" &&
    Number.isSafeInteger(order.assignedCarrierId) &&
    order.assignedCarrierId > 0
  ) {
    return order.assignedCarrierId;
  }

  return null;
}

function getAssignedCarrierName(
  order: ShipdayOrderDetails
): string | null {
  const name =
    order.assignedCarrier?.name;

  if (
    typeof name !== "string" ||
    !name.trim()
  ) {
    return null;
  }

  return name.trim();
}

interface ResolvedLiaDriver {
  driverId: string;

  carrierId: number;

  name: string | null;
}

async function resolveLiaDriver(
  carrierId: number
): Promise<ResolvedLiaDriver | null> {
  const snapshot =
    await getFirestore("default")
      .collection("drivers")
      .where(
        "shipday.carrierId",
        "==",
        carrierId
      )
      .limit(2)
      .get();

  if (snapshot.empty) {
    /*
      Shipday may assign an external carrier, or the LIA-to-Shipday carrier
      mapping may not have been synchronized yet. This is not a delivery
      synchronization failure; the order can still receive its status update.
    */
    console.warn(
      "No LIA driver is connected to the assigned Shipday carrier.",
      {
        carrierId,
      }
    );

    return null;
  }

  if (snapshot.size > 1) {
    throw new Error(
      `Multiple LIA drivers are connected to Shipday carrier ${carrierId}.`
    );
  }

  const document =
    snapshot.docs[0];

  const driver =
    document.data();

  if (driver.isApproved !== true) {
    console.warn(
      "The assigned Shipday carrier is linked to an unapproved LIA driver.",
      {
        carrierId,
        driverId: document.id,
      }
    );

    return null;
  }

  if (await isAccountDeletionRestricted(document.id)) {
    console.warn(
      "Shipday assigned a driver whose account deletion is pending.",
      {carrierId, driverId: document.id}
    );
    return null;
  }

  const firstName =
    typeof driver.firstName === "string"
      ? driver.firstName.trim()
      : "";

  const lastName =
    typeof driver.lastName === "string"
      ? driver.lastName.trim()
      : "";

  const fullName =
    `${firstName} ${lastName}`.trim();

  return {
    driverId:
      document.id,

    carrierId,

    name:
      fullName || null,
  };
}

/*
|--------------------------------------------------------------------------
| Delivery Sync Service
|--------------------------------------------------------------------------
*/

export class DeliverySyncService {
  /*
  |--------------------------------------------------------------------------
  | Firestore
  |--------------------------------------------------------------------------
  */

  private get db() {
    return getFirestore("default");
  }


  /*
  |--------------------------------------------------------------------------
  | Synchronize Every Active Delivery
  |--------------------------------------------------------------------------
  */

  async syncActiveDeliveries(): Promise<void> {
    console.log(
      "Starting delivery synchronization..."
    );

    const snapshot =
      await this.db
        .collection("orders")
        .where(
          "shipday.active",
          "==",
          true
        )
        .get();

    console.log(
      `Found ${snapshot.size} active deliveries.`
    );

    for (
      const document of
      snapshot.docs
    ) {
      try {
        await this.checkOrder(
          document.id
        );
      } catch (error) {
        /*
          A single provider failure must not abort the scheduled pass.
          The next interval will retry this delivery while the other active
          deliveries continue synchronizing now.
        */
        console.error(
          "Unable to synchronize scheduled delivery; continuing with remaining deliveries.",
          {
            orderId: document.id,
            error,
          }
        );
      }
    }

    console.log(
      "Delivery synchronization complete."
    );
  }


  /*
   * True when nobody asked Shipday about this order in the last seconds.
   * Open order pages and the background job share this limit.
   */
  private async mayAsk(orderId: string): Promise<boolean> {
    const reference = this.db.collection("deliveryChecks").doc(orderId);
    return this.db.runTransaction(async (transaction) => {
      const last = (await transaction.get(reference)).data()?.checkedAt;
      const now = Date.now();
      if (last instanceof Timestamp && now - last.toMillis() < MINIMUM_CHECK_INTERVAL_MS) return false;
      transaction.set(reference, {
        checkedAt: Timestamp.fromMillis(now),
        expiresAt: Timestamp.fromMillis(now + CHECK_RECORD_LIFETIME_MS),
      }, {merge: true});
      return true;
    });
  }

  /* Updates one order from Shipday. Returns whether it asked. */
  async checkOrder(orderId: string): Promise<boolean> {
    const allowed = await this.mayAsk(orderId);
    if (allowed) await this.syncOrder(orderId);
    return allowed;
  }

  /* Looks once more for the proof of a delivered order that has none. */
  async findMissingProof(orderId: string): Promise<void> {
    if (await this.mayAsk(orderId)) await this.copyProof(orderId);
  }

  /* Tries again for the deliveries whose proof was missing or failed. */
  async retryMissingProofs(): Promise<void> {
    const due = await this.db.collection("deliveryChecks")
      .where("nextProofAt", "<=", Timestamp.now())
      .limit(PROOF_RETRIES_PER_RUN)
      .get();
    await Promise.all(due.docs.map(async (document) => {
      /* Planned first, so an overlapping run doesn't repeat this one. */
      await this.planProofCheck(document.id, Number(document.data().proofAttempt) + 1);
      try {
        if (await this.copyProof(document.id)) await this.planProofCheck(document.id, PROOF_RETRY_MINUTES.length);
      } catch (error) {
        console.error("Unable to look for delivery proof.", {orderId: document.id, error});
      }
    }));
  }

  /* After the last attempt there is no next one. */
  private async planProofCheck(orderId: string, attempt: number): Promise<void> {
    const minutes = PROOF_RETRY_MINUTES[attempt];
    const now = Date.now();
    await this.db.collection("deliveryChecks").doc(orderId).set({
      proofAttempt: attempt,
      nextProofAt: minutes === undefined ? FieldValue.delete() : Timestamp.fromMillis(now + minutes * 60_000),
      expiresAt: Timestamp.fromMillis(now + CHECK_RECORD_LIFETIME_MS),
    }, {merge: true});
  }

  /* Saves what Shipday has now. Returns whether LIA has all of it. */
  private async copyProof(orderId: string): Promise<boolean> {
    const reference = this.db.collection("orders").doc(orderId);
    const order = (await reference.get()).data();
    if (typeof order?.orderNumber !== "string" || !order.shipday?.orderId) return true;
    const shipdayOrder = await shipdayService.getOrderDetails(order.orderNumber);
    if (!isShipdayOrderDetails(shipdayOrder)) throw new Error("Shipday returned an invalid order.");
    const {proof, changed, complete} = await copyDeliveryProof(orderId, shipdayOrder.proofOfDelivery, order.delivery?.proofOfDelivery);
    if (changed) await reference.update({"delivery.proofOfDelivery": {...proof, receivedAt: new Date()}});
    return complete;
  }


  /*
  |--------------------------------------------------------------------------
  | Synchronize One Order
  |--------------------------------------------------------------------------
  */

  async syncOrder(
    orderId: string
  ): Promise<void> {
    console.log(
      `Synchronizing delivery for order ${orderId}`
    );

    /*
      Step 1:
      Load the Firestore order.
    */
    const orderDoc =
      await this.db
        .collection("orders")
        .doc(orderId)
        .get();

    if (!orderDoc.exists) {
      throw new Error(
        "Order not found."
      );
    }

    const order =
      orderDoc.data();

    if (!order) {
      throw new Error(
        "Order data is missing."
      );
    }

    /*
      Step 2:
      Verify that the order has a Shipday delivery.
    */
    if (!order.shipday?.orderId) {
      console.log(
        "Order has no Shipday delivery."
      );

      return;
    }

    if (
      typeof order.orderNumber !==
        "string" ||
      !order.orderNumber.trim()
    ) {
      throw new Error(
        "The order does not have a valid order number."
      );
    }

    /*
      Step 3:
      Load the latest delivery information from Shipday.
    */
    const rawShipdayOrder =
      await shipdayService
        .getOrderDetails(
          order.orderNumber
        );

    if (
      !isShipdayOrderDetails(
        rawShipdayOrder
      )
    ) {
      throw new Error(
        "Shipday returned an invalid order-details response."
      );
    }

    const shipdayOrder =
      rawShipdayOrder;

        const assignedCarrierId =
      getAssignedCarrierId(
        shipdayOrder
      );

    let resolvedDriver:
      ResolvedLiaDriver | null =
        null;

    let driverResolutionFailed =
      false;

    if (assignedCarrierId) {
      try {
        resolvedDriver =
          await resolveLiaDriver(
            assignedCarrierId
          );
      } catch (error) {
        /*
          A broken carrier mapping must not prevent Shipday's order status
          from being synchronized. Keep the existing driver snapshot when the
          lookup itself fails so a transient Firestore failure cannot erase it.
        */
        console.error(
          "Unable to resolve the LIA driver for the assigned Shipday carrier.",
          {
            orderId,
            carrierId: assignedCarrierId,
            error,
          }
        );

        driverResolutionFailed =
          true;
      }
    }

    /*
      Shipday documents -1 as the explicit no-carrier value. An assigned
      external carrier also has no LIA driver record, so remove a prior LIA
      driver snapshot in both cases rather than showing the wrong driver.
    */
    const shouldClearDriver =
      order.assignedCarrierId === -1 ||
      (Boolean(assignedCarrierId) &&
        !driverResolutionFailed &&
        resolvedDriver === null);

    const shipdayOrderState =
      shipdayOrder
        .orderStatus
        .orderState
        .trim();

    console.log(
      "Latest Shipday delivery received.",
      {
        orderNumber: order.orderNumber,
        orderState: shipdayOrderState,
        hasSignature:
          Boolean(
            shipdayProofUrls(
              shipdayOrder.proofOfDelivery,
            ).signatureUrl,
          ),
        proofImageCount:
          shipdayProofUrls(
            shipdayOrder.proofOfDelivery,
          ).imageUrls.length,
      },
    );

    /*
      Step 4:
      Convert the Shipday state into LIA statuses.
    */
    const mappedStatus =
      mapShipdayStatus(
        shipdayOrderState
      );

    console.log(
      "Mapped Shipday status:",
      mappedStatus
    );

    /*
     * Shipday's links are copied into LIA's private storage. A missing or
     * failed file never delays the delivery itself; it is tried again later.
     */
    const {
      proof: deliveryProof,
      changed: proofChanged,
      complete: proofComplete,
    } = await copyDeliveryProof(
      orderId,
      shipdayOrder.proofOfDelivery,
      order.delivery?.proofOfDelivery,
    );

    /*
      Step 5:
      Skip the Firestore update when nothing changed.
    */
    const driverAlreadySynchronized =
      shouldClearDriver
        ? !order.delivery?.driverId &&
          !order.delivery?.shipdayCarrierId &&
          !order.delivery?.driverName
        : resolvedDriver
        ? order.delivery?.driverId ===
            resolvedDriver.driverId &&
          order.delivery?.shipdayCarrierId ===
            resolvedDriver.carrierId
        : true;

    if (
      order.shipday?.status ===
        mappedStatus.shipdayStatus &&
      /* Before pickup, Shipday's status doesn't change the LIA status. */
      (!mappedStatus.orderStatus ||
        order.status === mappedStatus.orderStatus) &&
      driverAlreadySynchronized &&
      !proofChanged
    ) {
      console.log(
        "Order already synchronized."
      );

      return;
    }

    /*
      Step 6:
      Prepare the Firestore update.
    */
    const now =
      new Date();

    const updateData:
      Record<string, unknown> = {
        "shipday.status":
          mappedStatus.shipdayStatus,

        "shipday.lastUpdated":
          now,

        "shipday.lastSyncAt":
          now,
      };

    if (proofChanged) {
      updateData[
        "delivery.proofOfDelivery"
      ] = {
        signature:
          deliveryProof.signature,
        images:
          deliveryProof.images,
        receivedAt:
          now,
      };
    }

    if (resolvedDriver) {
      updateData[
        "delivery.driverId"
      ] =
        resolvedDriver.driverId;

      updateData[
        "delivery.shipdayCarrierId"
      ] =
        resolvedDriver.carrierId;

      updateData[
        "delivery.driverName"
      ] =
        resolvedDriver.name ??
        getAssignedCarrierName(
          shipdayOrder
        );

      updateData[
        "delivery.assignedAt"
      ] =
        order.delivery?.assignedAt ??
        now;
    }

    if (shouldClearDriver) {
      updateData[
        "delivery.driverId"
      ] = FieldValue.delete();

      updateData[
        "delivery.shipdayCarrierId"
      ] = FieldValue.delete();

      updateData[
        "delivery.driverName"
      ] = FieldValue.delete();

      updateData[
        "delivery.assignedAt"
      ] = FieldValue.delete();
    }

    /*
      Update the LIA business status only when the mapper returns one.
    */
    if (
      mappedStatus.orderStatus
    ) {
      updateData.status =
        mappedStatus.orderStatus;

      updateData.statusHistory =
        FieldValue.arrayUnion({
          status:
            mappedStatus.orderStatus,

          timestamp:
            now,

          note:
            "Updated from Shipday",
        });
    }

    /*
      Stop polling terminal deliveries.
    */
    if (
      mappedStatus.shipdayStatus ===
        "delivered" ||
      mappedStatus.shipdayStatus ===
        "cancelled" ||
      mappedStatus.shipdayStatus ===
        "failed"
    ) {
      updateData[
        "shipday.active"
      ] = false;
    }

    try {
      await orderDoc.ref.update(
        updateData,
        {lastUpdateTime: orderDoc.updateTime}
      );
    } catch (error) {
      /* Never overwrite a newer change; the next check looks again. */
      if ((error as {code?: unknown}).code !== CHANGED_SINCE_READ) throw error;
      console.log("The order changed during the check; trying again next time.");
      return;
    }

    console.log(
      "Firestore synchronized successfully."
    );

    if (mappedStatus.shipdayStatus === "delivered" && !proofComplete) {
      await this.planProofCheck(orderId, 0);
    }
  }
}


/*
|--------------------------------------------------------------------------
| Shared Service
|--------------------------------------------------------------------------
*/

export const deliverySyncService =
  new DeliverySyncService();
