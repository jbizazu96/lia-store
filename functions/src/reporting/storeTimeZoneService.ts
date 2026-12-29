import * as admin from "firebase-admin";
import {getFirestore} from "firebase-admin/firestore";
import {PLATFORM_REPORTING_TIME_ZONE} from "../payment/pricing/paymentPricingConfig";

if (admin.apps.length === 0) admin.initializeApp();
const db = getFirestore("default");
type Data = Record<string, unknown>;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * The time zone of a store's or driver's home delivery zone. Daily totals and
 * the reports that read them must both use this, or orders land on the wrong day.
 */
export async function resolveHomeTimeZone(account: Data | undefined): Promise<string> {
  const zoneId = text(account?.homeZoneId);
  if (!zoneId) return PLATFORM_REPORTING_TIME_ZONE;
  const zone = await db.collection("deliveryZones").doc(zoneId).get();
  const candidate = text(zone.data()?.timeZone);
  try {
    new Intl.DateTimeFormat("en-US", {timeZone: candidate}).format();
    return candidate;
  } catch {
    return PLATFORM_REPORTING_TIME_ZONE;
  }
}

/**
 * The time zone a store's saved daily totals were grouped in, or null when
 * they were never built. Totals saved before the zone was recorded used the
 * store's own field, or Chicago.
 */
export function savedSummaryTimeZone(store: Data | undefined): string | null {
  if (store?.performanceSummaryVersion !== 1) return null;
  return text(store.performanceSummaryTimeZone) || text(store.timeZone) || PLATFORM_REPORTING_TIME_ZONE;
}
