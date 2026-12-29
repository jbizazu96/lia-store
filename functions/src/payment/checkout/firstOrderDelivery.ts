/*
 * A customer's first order is delivered free, and LIA pays the fee.
 *
 * The order keeps the usual fee as `waivedDeliveryFeeAmount`, so the driver
 * and the store are paid as on any other order.
 */
import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {HttpsError} from "firebase-functions/v2/https";
import type Stripe from "stripe";

/* A paid order is normally confirmed within seconds. */
const CONFIRMATION_WAIT_MS = 10 * 60_000;
const ORDERS_CHECKED = 20;

/* On unless an admin turns it off. Saved with the standard prices. */
export function firstOrderFreeDeliveryOn(settings: {firstOrderFreeDelivery?: unknown} | undefined): boolean {
  return settings?.firstOrderFreeDelivery !== false;
}

/* A cancelled order was refunded and never delivered, so it doesn't count. */
export async function isFirstOrder(uid: string): Promise<boolean> {
  const orders = await getFirestore("default").collection("orders")
    .where("customer.uid", "==", uid)
    .where("checkoutStatus", "==", "confirmed")
    .select("status")
    .limit(ORDERS_CHECKED)
    .get();
  return orders.size < ORDERS_CHECKED && orders.docs.every((order) => order.get("status") === "cancelled");
}

export async function hasFirstOrderFreeDelivery(uid: string): Promise<boolean> {
  const [settings, first] = await Promise.all([
    getFirestore("default").collection("settings").doc("marketplacePayment").get(),
    isFirstOrder(uid),
  ]);
  return first && firstOrderFreeDeliveryOn(settings.data());
}

interface FirstOrderCheckout {
  orderId: string;
  checkoutSessionId: string;
  paymentIntentId: string;
}

const tryAgain = () => new HttpsError("aborted", "Your checkout changed. Please try again.");

async function closeCheckout(
  stripe: Pick<Stripe, "paymentIntents">,
  checkout: FirstOrderCheckout,
  openedAt: number,
): Promise<void> {
  const db = getFirestore("default");
  const payment = await stripe.paymentIntents.retrieve(checkout.paymentIntentId)
    .catch((error: {code?: unknown}) => {
      /* For example a payment from Stripe's test mode, after going live. */
      if (error.code === "resource_missing") return null;
      throw error;
    });
  if (!payment) return;
  if (payment.status === "succeeded" || payment.status === "processing") {
    const order = await db.collection("orders").doc(checkout.orderId).get();
    if (order.get("checkoutStatus") !== "confirmed" && Date.now() - openedAt < CONFIRMATION_WAIT_MS) {
      throw new HttpsError(
        "failed-precondition",
        "We're still confirming your last payment. Please wait a moment and try again.",
      );
    }
    return;
  }
  if (payment.status !== "canceled") {
    /* Refused when the customer pays at this very moment. */
    await stripe.paymentIntents.cancel(checkout.paymentIntentId).catch((error: unknown) => {
      console.warn("Unable to close an earlier first-order checkout.", {orderId: checkout.orderId, error});
      throw tryAgain();
    });
  }
  const session = db.collection("checkoutSessions").doc(checkout.checkoutSessionId);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(session);
    if (snapshot.get("status") !== "awaiting_payment") return;
    transaction.update(session, {
      status: "expired",
      expiredAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}

/*
 * Only one unpaid first-order checkout can be open at a time. Otherwise a
 * customer could open several and pay them all without a delivery fee.
 */
export async function claimFirstOrder(
  stripe: Pick<Stripe, "paymentIntents">,
  uid: string,
  checkout: FirstOrderCheckout,
): Promise<void> {
  const db = getFirestore("default");
  const claim = db.collection("firstOrderCheckouts").doc(uid);
  for (let attempt = 0; attempt < 3; attempt++) {
    const saved = await claim.get();
    const earlier = saved.data() as FirstOrderCheckout | undefined;
    if (earlier?.paymentIntentId === checkout.paymentIntentId) return;
    if (earlier) await closeCheckout(stripe, earlier, saved.updateTime?.toMillis() ?? 0);
    const claimed = await db.runTransaction(async (transaction) => {
      const latest = await transaction.get(claim);
      if (latest.get("paymentIntentId") !== earlier?.paymentIntentId) return false;
      transaction.set(claim, {...checkout, updatedAt: FieldValue.serverTimestamp()});
      return true;
    });
    if (claimed) return;
  }
  throw tryAgain();
}
