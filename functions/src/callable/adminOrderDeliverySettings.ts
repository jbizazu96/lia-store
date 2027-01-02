import * as admin from "firebase-admin";
import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {requireAdminPermission} from "../admin/adminAuthorizationService";
import {writeAdminAuditLog} from "../admin/adminAuditLogService";
import {getOrderDeliveryPolicy, ORDER_DELIVERY_POLICY_DOCUMENT, parseOrderDeliveryPolicy} from "../admin/orderDeliveryPolicy";
import {MAXIMUM_ORDER_HOURS_MINUTES, type OrderHours} from "../common/orderHours";
if (admin.apps.length === 0) admin.initializeApp();
const db = getFirestore("default");
function record(value: unknown): Record<string, unknown> { return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}; }
function valid(value: Record<string, unknown>): boolean { const intervals = record(value.reminderIntervalsMinutes); const scheduling = record(value.scheduling); const hours = record(value.orderHours); return typeof value.minutesPerMile === "number" && Number.isInteger(value.minutesPerMile) && value.minutesPerMile >= 1 && value.minutesPerMile <= 60 && typeof value.defaultPreparationMinutes === "number" && Number.isInteger(value.defaultPreparationMinutes) && value.defaultPreparationMinutes >= 0 && value.defaultPreparationMinutes <= 180 && [intervals.pending, intervals.accepted, intervals.preparing].every((item) => typeof item === "number" && Number.isInteger(item) && item >= 5 && item <= 1440) && typeof scheduling.pickupEnabled === "boolean" && typeof scheduling.deliveryEnabled === "boolean" && Number.isInteger(scheduling.maximumDaysAhead) && Number(scheduling.maximumDaysAhead) >= 1 && Number(scheduling.maximumDaysAhead) <= 30 && Number.isInteger(scheduling.slotIntervalMinutes) && Number(scheduling.slotIntervalMinutes) >= 15 && Number(scheduling.slotIntervalMinutes) <= 120 && Number.isInteger(scheduling.defaultOrdersPerSlot) && Number(scheduling.defaultOrdersPerSlot) >= 1 && Number(scheduling.defaultOrdersPerSlot) <= 100 && [hours.startAfterMinutes, hours.endBeforeMinutes].every((item) => Number.isInteger(item) && Number(item) >= 0 && Number(item) <= MAXIMUM_ORDER_HOURS_MINUTES); }

const BATCH = 400;
/* Every public store carries LIA's hours, so open pages and apps follow a change by themselves. */
async function tellStores(orderHours: OrderHours): Promise<void> {
  const stores = await db.collection("storePublicProfiles").select().get();
  for (let start = 0; start < stores.docs.length; start += BATCH) {
    const batch = db.batch();
    stores.docs.slice(start, start + BATCH).forEach((store) => batch.set(store.ref, {orderHours}, {merge: true}));
    await batch.commit();
  }
}

export const getAdminOrderDeliveryPolicy = onCall({region: "us-central1"}, async (request) => { await requireAdminPermission(request, "settings"); return {policy: await getOrderDeliveryPolicy()}; });
export const saveAdminOrderDeliveryPolicy = onCall({region: "us-central1"}, async (request) => { const administrator = await requireAdminPermission(request, "settings", "write"); const sent = record(record(request.data).policy); const before = await getOrderDeliveryPolicy(); /* Pages from before this setting don't send it. */ const input = {...sent, orderHours: sent.orderHours ?? before.orderHours}; if (!valid(input)) throw new HttpsError("invalid-argument", "Provide valid order and delivery policy values."); const policy = parseOrderDeliveryPolicy(input); await db.collection("settings").doc(ORDER_DELIVERY_POLICY_DOCUMENT).set({...policy, updatedAt: FieldValue.serverTimestamp(), updatedBy: administrator.uid}, {merge: true}); if (JSON.stringify(policy.orderHours) !== JSON.stringify(before.orderHours)) await tellStores(policy.orderHours); await writeAdminAuditLog(administrator, {action: "order_delivery_policy_updated", targetType: "settings", targetId: ORDER_DELIVERY_POLICY_DOCUMENT, details: {minutesPerMile: policy.minutesPerMile, defaultPreparationMinutes: policy.defaultPreparationMinutes, pendingReminderMinutes: policy.reminderIntervalsMinutes.pending, acceptedReminderMinutes: policy.reminderIntervalsMinutes.accepted, preparingReminderMinutes: policy.reminderIntervalsMinutes.preparing, scheduledPickupEnabled: policy.scheduling.pickupEnabled, scheduledDeliveryEnabled: policy.scheduling.deliveryEnabled, maximumDaysAhead: policy.scheduling.maximumDaysAhead, slotIntervalMinutes: policy.scheduling.slotIntervalMinutes, defaultOrdersPerSlot: policy.scheduling.defaultOrdersPerSlot, orderHoursStartAfterMinutes: policy.orderHours.startAfterMinutes, orderHoursEndBeforeMinutes: policy.orderHours.endBeforeMinutes}}); return {success: true}; });
