import * as admin from "firebase-admin";
import {FieldValue, getFirestore} from "firebase-admin/firestore";

if (admin.apps.length === 0) admin.initializeApp();

/* Open apps listen to this and ask for Home's promotions and stores again. */
export async function announceHomeChange(): Promise<void> {
  await getFirestore("default").collection("publicSignals").doc("home").set({changedAt: FieldValue.serverTimestamp()});
}
