/*
|--------------------------------------------------------------------------
| Customer delivery proof
|--------------------------------------------------------------------------
|
| Delivery proof is copied from Shipday into private LIA Storage by the
| delivery sync. This callable verifies ownership and returns short-lived
| URLs only for the customer who placed the completed order.
|
*/

import * as admin from "firebase-admin";
import {
  getFirestore,
} from "firebase-admin/firestore";
import {
  HttpsError,
  onCall,
} from "firebase-functions/v2/https";
import {deliveryProofLinks} from "../delivery/deliveryProof";

if (admin.apps.length === 0) {
  admin.initializeApp();
}

const db = getFirestore("default");

function text(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

function record(
  value: unknown,
): Record<string, unknown> {
  return value &&
    typeof value === "object" &&
    !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export const getCustomerDeliveryProof = onCall(
  {region: "us-central1"},
  async (request) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "Sign in to view delivery proof.",
      );
    }

    const orderId = text(
      record(request.data).orderId,
    );

    if (
      !orderId ||
      orderId.includes("/") ||
      orderId.includes("\\")
    ) {
      throw new HttpsError(
        "invalid-argument",
        "A valid order is required.",
      );
    }

    const [customer, order] = await Promise.all([
      db.collection("users").doc(request.auth.uid).get(),
      db.collection("orders").doc(orderId).get(),
    ]);
    const orderData = order.data() ?? {};
    const orderCustomer = record(
      orderData.customer,
    );

    if (
      !customer.exists ||
      customer.data()?.accountType !== "customer" ||
      customer.data()?.isActive === false ||
      !order.exists ||
      text(orderCustomer.uid) !== request.auth.uid ||
      orderData.checkoutStatus !== "confirmed" ||
      orderData.status !== "completed"
    ) {
      throw new HttpsError(
        "permission-denied",
        "You are not authorized to view this delivery proof.",
      );
    }

    return {
      proof: await deliveryProofLinks(orderId, record(orderData.delivery).proofOfDelivery),
    };
  },
);
