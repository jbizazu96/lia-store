import {createRequire} from "node:module";
import {resolve} from "node:path";
import {afterAll, beforeAll, describe, expect, it, vi} from "vitest";

/* These tests write data, so they must never reach a real project. */
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run this test with npm run test:rules, which starts the emulator.");

type Callable = {run: (request: unknown) => Promise<Record<string, unknown>>};
type Seed = {doc: (path: string) => {
  set: (data: unknown, options?: {merge: boolean}) => Promise<unknown>;
  get: () => Promise<{data: () => Record<string, unknown> | undefined}>;
}};

let getAnalytics: Callable;
let getDashboard: Callable;
let syncOrder: (orderId: string) => Promise<void>;
let db: Seed;

/* Wednesday, 12:30 PM in Chicago. */
const NOW = new Date("2026-08-12T17:30:00.000Z");

async function seedStore(storeId: string, paidTimes: string[]) {
  const ownerId = `${storeId}-owner`;
  await db.doc(`users/${ownerId}`).set({accountType: "store_owner", storeId});
  await db.doc(`stores/${storeId}`).set({ownerId, name: "Test store", isApproved: true, onboardingCompleted: true});
  await Promise.all(paidTimes.map(async (paidAt, index) => {
    const orderId = `${storeId}-order-${index}`;
    await db.doc(`orders/${orderId}`).set({
      store: {id: storeId}, customer: {uid: "customer-1", name: "Ada"}, checkoutStatus: "confirmed", status: "completed",
      payment: {status: "paid", paidAt: new Date(paidAt)}, createdAt: new Date(paidAt),
      pricing: {subtotalAmount: 1000, taxAmount: 0}, items: [],
    });
    await db.doc(`paymentSettlements/${orderId}`).set({storeAmount: 900});
  }));
  return {auth: {uid: ownerId, token: {}}, data: {period: "week"}};
}

beforeAll(async () => {
  vi.useFakeTimers({toFake: ["Date"], now: NOW});
  const functionsRequire = createRequire(resolve("functions/package.json"));
  functionsRequire("firebase-admin/app").initializeApp({projectId: "demo-lia-store-tests"});
  const functions = await import("../../functions/src/callable/storeWorkspace");
  getAnalytics = functions.getStoreWorkspaceAnalytics as unknown as Callable;
  getDashboard = functions.getStoreWorkspaceDashboard as unknown as Callable;
  syncOrder = (await import("../../functions/src/reporting/storePerformanceSummaryService")).synchronizeStorePerformanceSummary;
  db = functionsRequire("firebase-admin/firestore").getFirestore("default");
});

afterAll(() => {
  vi.useRealTimers();
});

describe("store growth", () => {
  it("counts the previous week only up to the same day and time", async () => {
    const request = await seedStore("growth-store", [
      "2026-08-03T15:00:00.000Z", /* last Monday */
      "2026-08-05T17:00:00.000Z", /* last Wednesday, 12:00 PM */
      "2026-08-05T17:45:00.000Z", /* last Wednesday, 12:45 PM: too late to count */
      "2026-08-07T15:00:00.000Z", /* last Friday: too late to count */
      "2026-08-10T15:00:00.000Z",
      "2026-08-11T15:00:00.000Z",
      "2026-08-12T15:00:00.000Z",
    ]);
    expect(await getAnalytics.run(request)).toMatchObject({totalOrders: 3, orderGrowth: 50, revenueGrowth: 50, growthBasis: "same_point"});
    expect((await getDashboard.run(request)).stats).toMatchObject({totalOrders: 7, weeklyGrowth: 50, earningsGrowth: 50, growthBasis: "same_point"});
  });

  it("gives no percentage when the previous week was empty by this point", async () => {
    const request = await seedStore("new-store", ["2026-08-07T15:00:00.000Z", "2026-08-11T15:00:00.000Z"]);
    expect(await getAnalytics.run(request)).toMatchObject({totalOrders: 1, orderGrowth: null, revenueGrowth: null});
    expect((await getDashboard.run(request)).stats).toMatchObject({weeklyGrowth: null, earningsGrowth: null});
  });
});

describe("store time zone", () => {
  const ordersByDay = (report: Record<string, unknown>) =>
    Object.fromEntries((report.orderSeries as Array<{label: string; value: number}>).filter((day) => day.value > 0).map((day) => [day.label, day.value]));

  /* 9:30 PM on Monday in Los Angeles, already 11:30 PM in Chicago; and
   * 11:30 PM on Monday in Los Angeles, already Tuesday in Chicago. */
  const LATE_ORDERS = ["2026-08-11T04:30:00.000Z", "2026-08-11T06:30:00.000Z"];

  beforeAll(async () => {
    await db.doc("deliveryZones/la").set({timeZone: "America/Los_Angeles"});
    await db.doc("deliveryZones/broken").set({timeZone: "Not/AZone"});
  });

  it("puts late orders on the store's own day", async () => {
    const request = await seedStore("la-store", LATE_ORDERS);
    await db.doc("stores/la-store").set({homeZoneId: "la"}, {merge: true});
    const report = await getAnalytics.run(request);
    expect(ordersByDay(report)).toEqual({"2026-08-10": 2});
    expect((report.peakHours as number[])[23]).toBe(1);
  });

  it("moves totals that were already saved in Chicago time, without counting twice", async () => {
    const request = await seedStore("moved-store", LATE_ORDERS);
    expect(ordersByDay(await getAnalytics.run(request))).toEqual({"2026-08-10": 1, "2026-08-11": 1});

    /* The state live stores are in: complete, with no recorded time zone. */
    await db.doc("stores/moved-store").set({homeZoneId: "la", performanceSummaryTimeZone: null}, {merge: true});
    const report = await getAnalytics.run(request);
    expect(ordersByDay(report)).toEqual({"2026-08-10": 2});
    expect(report).toMatchObject({totalOrders: 2, netStoreEarnings: 18, timeZone: "America/Los_Angeles"});
    expect((await getDashboard.run(request)).stats).toMatchObject({totalOrders: 2, netStoreEarnings: 18});
    expect((await db.doc("stores/moved-store").get()).data()).toMatchObject({performanceSummaryTimeZone: "America/Los_Angeles"});
  });

  it("still counts older orders when a new order arrives before the first report", async () => {
    const request = await seedStore("first-report-store", LATE_ORDERS);
    await syncOrder("first-report-store-order-1");
    expect(await getAnalytics.run(request)).toMatchObject({totalOrders: 2});
  });

  it("uses Chicago time when the zone has no valid time zone", async () => {
    const request = await seedStore("broken-zone-store", LATE_ORDERS);
    await db.doc("stores/broken-zone-store").set({homeZoneId: "broken"}, {merge: true});
    const report = await getAnalytics.run(request);
    expect(report.timeZone).toBe("America/Chicago");
    expect(ordersByDay(report)).toEqual({"2026-08-10": 1, "2026-08-11": 1});
  });
});
