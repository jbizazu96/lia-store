import {createRequire} from "node:module";
import {resolve} from "node:path";
import {afterAll, beforeAll, describe, expect, it, vi} from "vitest";

/* These tests write data, so they must never reach a real project. */
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run this test with npm run test:rules, which starts the emulator.");

type Callable = {run: (request: unknown) => Promise<Record<string, unknown>>};

let getPayments: Callable;
let getSummary: Callable;
let getEarnings: Callable;
let db: {doc: (path: string) => {set: (data: unknown) => Promise<unknown>}};

/* Wednesday August 12, 9:30 PM in Chicago: already August 13 on the server. */
const NOW = new Date("2026-08-13T02:30:00.000Z");

async function seedDriver(uid: string, homeZoneId: string | null, payouts: Array<[amount: number, completedAt: string | null]>) {
  await db.doc(`users/${uid}`).set({accountType: "driver"});
  await db.doc(`drivers/${uid}`).set({ownerUid: uid, isApproved: true, status: "approved", homeZoneId});
  await Promise.all(payouts.map(([amount, completedAt], index) => db.doc(`paymentTransfers/${uid}-${index}`).set({
    recipient: {id: uid, type: "driver"}, amount, status: completedAt ? "completed" : "pending",
    ...(completedAt ? {completedAt} : {}), createdAt: "2026-07-01T00:00:00.000Z", updatedAt: completedAt ?? NOW.toISOString(),
  })));
  return {auth: {uid, token: {}}, data: {}};
}

beforeAll(async () => {
  vi.useFakeTimers({toFake: ["Date"], now: NOW});
  const functionsRequire = createRequire(resolve("functions/package.json"));
  functionsRequire("firebase-admin/app").initializeApp({projectId: "demo-lia-store-tests"});
  const functions = await import("../../functions/src/callable/driverWorkspace");
  getPayments = functions.getDriverWorkspacePayments as unknown as Callable;
  getSummary = functions.getDriverWorkspaceSummary as unknown as Callable;
  getEarnings = functions.getDriverWorkspaceEarnings as unknown as Callable;
  db = functionsRequire("firebase-admin/firestore").getFirestore("default");
  await db.doc("deliveryZones/driver-la").set({timeZone: "America/Los_Angeles"});
});

afterAll(() => {
  vi.useRealTimers();
});

describe("driver earnings", () => {
  it("adds up what was paid today, in the last seven days, this month and in total", async () => {
    const request = await seedDriver("driver-chicago", null, [
      [100, "2026-08-12T05:00:00.000Z"], /* today, midnight */
      [200, "2026-08-12T04:59:59.000Z"], /* yesterday, 11:59 PM */
      [400, "2026-08-06T05:00:00.000Z"], /* first of the seven days */
      [800, "2026-08-06T04:59:59.000Z"], /* eight days ago */
      [1600, "2026-08-01T05:00:00.000Z"], /* first of the month */
      [3200, "2026-08-01T04:59:59.000Z"], /* last month */
      [6400, null], /* not paid yet */
    ]);
    const totals = {today: 1, week: 7, month: 31, lifetime: 63, paid: 63, pending: 64};
    expect((await getPayments.run(request)).totals).toEqual(totals);
    expect((await getSummary.run(request)).totals).toEqual(totals);
  });

  it("starts the day at midnight where the driver works", async () => {
    const request = await seedDriver("driver-west", "driver-la", [
      [100, "2026-08-12T07:00:00.000Z"], /* today, midnight in Los Angeles */
      [200, "2026-08-12T06:00:00.000Z"], /* yesterday there, today in Chicago */
    ]);
    expect((await getPayments.run(request)).totals).toMatchObject({today: 1, week: 3});
  });

  it("shows seven days with every delivery, its store and its tip", async () => {
    const request = await seedDriver("driver-week", null, [
      [1240, "2026-08-13T01:00:00.000Z"], /* today */
      [810, "2026-08-12T05:00:00.000Z"], /* today, midnight */
      [500, "2026-08-06T05:00:00.000Z"], /* first of the seven days */
      [900, "2026-08-06T04:59:59.000Z"], /* the week before */
      [700, null],
    ]);
    await db.doc("orders/week-order").set({orderNumber: "LIA-1", store: {name: "Sample Market", phone: "555"}, customer: {name: "Private"}, pricing: {tipAmount: 400}});
    await db.doc("paymentTransfers/driver-week-0").set({
      recipient: {id: "driver-week", type: "driver"}, orderId: "week-order", amount: 1240, status: "completed",
      completedAt: "2026-08-13T01:00:00.000Z", createdAt: "2026-08-13T00:00:00.000Z", updatedAt: "2026-08-13T01:00:00.000Z",
    });
    type Week = {days: Array<{day: string; amount: number; deliveries: number}>; payments: Array<Record<string, unknown>>; waiting: Array<Record<string, unknown>>};

    const week = await getEarnings.run(request) as unknown as Week;
    expect(week.days.map(({day}) => day)).toEqual(["2026-08-06", "2026-08-07", "2026-08-08", "2026-08-09", "2026-08-10", "2026-08-11", "2026-08-12"]);
    expect(week.days[0]).toEqual({day: "2026-08-06", amount: 5, deliveries: 1});
    expect(week.days[6]).toEqual({day: "2026-08-12", amount: 20.5, deliveries: 2});
    expect(week.payments).toHaveLength(3);
    expect(week.payments[0]).toEqual({
      id: "driver-week-0", orderNumber: "LIA-1", storeName: "Sample Market", amount: 12.4, deliveryPay: 8.4, tip: 4, status: "paid",
      paidAt: "2026-08-13T01:00:00.000Z", createdAt: "2026-08-13T00:00:00.000Z", day: "2026-08-12",
    });
    expect(week.payments[1]).toMatchObject({storeName: null, tip: null, deliveryPay: null});
    expect(week.waiting).toMatchObject([{amount: 7, status: "pending"}]);

    const before = await getEarnings.run({...request, data: {weeksBack: 1}}) as unknown as Week;
    expect(before.days.map(({amount}) => amount)).toEqual([0, 0, 0, 0, 0, 0, 9]);
    expect(before.days[6].day).toBe("2026-08-05");
  });

  it("shows only the driver's own pay, and only to an approved driver", async () => {
    await seedDriver("driver-one", null, [[100, "2026-08-12T06:00:00.000Z"]]);
    const other = await seedDriver("driver-two", null, []);
    expect((await getEarnings.run(other)).payments).toEqual([]);
    await expect(getEarnings.run({...other, data: {weeksBack: -1}})).rejects.toMatchObject({code: "invalid-argument"});
    await expect(getEarnings.run({data: {}})).rejects.toMatchObject({code: "unauthenticated"});
    await db.doc("drivers/driver-two").set({ownerUid: "driver-two", isApproved: false, status: "suspended"});
    await expect(getEarnings.run(other)).rejects.toMatchObject({code: "permission-denied"});
  });

  it("goes through older payments without skipping one", async () => {
    const request = await seedDriver("driver-pages", null, [
      [100, "2026-08-12T06:00:00.000Z"], [200, "2026-08-11T06:00:00.000Z"], [300, null], [400, "2026-08-10T06:00:00.000Z"],
    ]);
    const seen: string[] = [];
    let cursor: unknown = "";
    do {
      const page = await getPayments.run({...request, data: {pageSize: 2, cursor}});
      seen.push(...(page.payments as Array<{id: string}>).map(({id}) => id));
      cursor = page.nextCursor;
    } while (cursor);
    expect(seen.sort()).toEqual(["driver-pages-0", "driver-pages-1", "driver-pages-2", "driver-pages-3"]);
  });

  it("tells the driver why a document was refused", async () => {
    const request = await seedDriver("driver-documents", null, []);
    await db.doc("drivers/driver-documents").set({
      ownerUid: "driver-documents", isApproved: true, status: "approved",
      driversLicense: {reviewStatus: "rejected", rejectionReason: "Too dark", issuingState: "TN", expirationDate: "2029-06-01", frontDocumentUrl: "private"},
      vehicleInsurance: {reviewStatus: "approved", rejectionReason: "An old reason", provider: "Sample"},
    });
    expect((await getSummary.run(request)).documents).toEqual([
      {label: "Driver license", reviewStatus: "rejected", expirationDate: "2029-06-01", rejectionReason: "Too dark", issuingState: "TN"},
      {label: "Vehicle insurance", reviewStatus: "approved", provider: "Sample"},
      {label: "Vehicle registration", reviewStatus: "missing"},
    ]);
  });
});
