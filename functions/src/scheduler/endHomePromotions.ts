import * as admin from "firebase-admin";
import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {announceHomeChange} from "../services/homeSignal";

if (admin.apps.length === 0) admin.initializeApp();

/* Turns off promotions whose end has passed. The app already hides them at that moment. */
export async function endHomePromotions(): Promise<void> {
  const active = await getFirestore("default").collection("homePromotions").where("isActive", "==", true).get();
  const ended = active.docs.filter((promotion) => {
    const endsAt = promotion.get("endsAt");
    return typeof endsAt === "string" && Date.parse(endsAt) <= Date.now();
  });
  /* If an admin saved it a moment ago, their choice stays; the next minute looks again. */
  const results = await Promise.allSettled(ended.map(({ref, updateTime}) =>
    ref.update({isActive: false, updatedAt: FieldValue.serverTimestamp()}, {lastUpdateTime: updateTime})));
  if (results.some(({status}) => status === "fulfilled")) await announceHomeChange();
}
