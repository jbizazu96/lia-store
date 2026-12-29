import * as admin from "firebase-admin";
import {getFirestore} from "firebase-admin/firestore";
import {parseMarketplacePricingPolicy} from "../payment/pricing/marketplacePricingPolicy";
import {zonePolicy} from "../payment/pricing/zonePolicy";
import {resolveZonePricingDecision} from "../payment/pricing/zonePricingResolutionService";

if (admin.apps.length === 0) admin.initializeApp();
const db = getFirestore("default");
const PAGE = 500;

type Data = Record<string, unknown>;
const record = (value: unknown): Data => value && typeof value === "object" && !Array.isArray(value) ? value as Data : {};

/* In a straight line. A road is never shorter. */
export function milesBetween(from: {latitude: number; longitude: number}, to: {latitude: number; longitude: number}): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const half = Math.sin(radians(to.latitude - from.latitude) / 2) ** 2
    + Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(radians(to.longitude - from.longitude) / 2) ** 2;
  return 3_958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(half)));
}

function place(value: unknown): {latitude: number; longitude: number} | null {
  const {latitude, longitude} = record(value);
  return typeof latitude === "number" && typeof longitude === "number" && (latitude !== 0 || longitude !== 0)
    ? {latitude, longitude}
    : null;
}

/*
 * Customers whose saved address the store may deliver to: a zone it serves,
 * not farther than LIA delivers there. Customers without an address are not
 * asked, because LIA can't know.
 */
export async function resolveStoreAudience(storeId: string): Promise<string[]> {
  const [profile, storeSnapshot, settings] = await Promise.all([
    db.collection("storePublicProfiles").doc(storeId).get(),
    db.collection("stores").doc(storeId).get(),
    db.collection("settings").doc("marketplacePayment").get(),
  ]);
  const store = record(storeSnapshot.data());
  const storePlace = place(store);
  /* Without a public profile, customers can't open the store. */
  if (!profile.exists || !storePlace) return [];
  const usual = parseMarketplacePricingPolicy(record(settings.data()));
  const zones = new Map<string, Promise<number>>();
  const farthest = (zoneId: string | null) => {
    if (!zoneId) return Promise.resolve(usual.maxRadiusMiles);
    const known = zones.get(zoneId) ?? db.collection("deliveryZones").doc(zoneId).get()
      .then((zone) => zonePolicy(zone, usual).maxRadiusMiles);
    zones.set(zoneId, known);
    return known;
  };

  const found: string[] = [];
  let last: FirebaseFirestore.QueryDocumentSnapshot | undefined;
  do {
    let customers = db.collection("users").where("accountType", "==", "customer").orderBy("__name__")
      .select("defaultAddress", "homeZoneId", "orderZoneIds", "isActive", "accountDeletionState").limit(PAGE);
    if (last) customers = customers.startAfter(last);
    const page = await customers.get();
    const near = await Promise.all(page.docs.map(async (customer) => {
      const data = customer.data();
      const home = place(data.defaultAddress);
      if (!home || data.isActive === false || ["deletion_pending", "deletion_processing"].includes(String(data.accountDeletionState))) return false;
      const decision = resolveZonePricingDecision(data, store);
      return decision.allowed && milesBetween(storePlace, home) <= await farthest(decision.pricingZoneId);
    }));
    page.docs.forEach((customer, index) => { if (near[index]) found.push(customer.id); });
    last = page.size === PAGE ? page.docs.at(-1) : undefined;
  } while (last);
  return found;
}
