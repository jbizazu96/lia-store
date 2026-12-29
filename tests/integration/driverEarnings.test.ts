import {createRequire} from "node:module";
import {resolve} from "node:path";
import {afterAll, beforeAll, describe, expect, it, vi} from "vitest";

/* These tests write data, so they must never reach a real project. */
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run this test with npm run test:rules, which starts the emulator.");

type Callable = {run: (request: unknown) => Promise<Record<string, unknown>>};

let getPayments: Callable;
let getSummary: Callable;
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
});
