import {createRequire} from "node:module";
import {resolve} from "node:path";
import {expect, it, vi} from "vitest";

/* This test writes data, so it must never reach a real project. */
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run this test with npm run test:rules, which starts the emulator.");

it("reminds a store about paid orders only, and once for each interval", async () => {
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  const functionsRequire = createRequire(resolve("functions/package.json"));
  const app = functionsRequire("firebase-admin/app");
  if (!app.getApps().length) app.initializeApp({projectId: "demo-lia-store-tests"});
  const {remindStoreOrders} = await import("../../functions/src/scheduler/remindStoreOrders");
  const db: import("firebase-admin/firestore").Firestore = functionsRequire("firebase-admin/firestore").getFirestore("default");
  const order = (orderNumber: string, status: string, checkoutStatus: string) => ({
    orderNumber, status, checkoutStatus, store: {ownerId: "reminder-owner"}, updatedAt: new Date(Date.now() - 3 * 60 * 60_000).toISOString(),
  });
  await Promise.all(Object.entries({
    "users/reminder-owner": {accountType: "store_owner"},
    "orders/reminder-paid": order("PAID", "pending", "confirmed"),
    "orders/reminder-cooking": order("COOKING", "preparing", "confirmed"),
    "orders/reminder-unpaid": order("UNPAID", "pending", "awaiting_payment"),
    "orders/reminder-done": order("DONE", "completed", "confirmed"),
  }).map(([path, data]) => db.doc(path).set(data)));

  const run = () => (remindStoreOrders as unknown as {run: (event: unknown) => Promise<void>}).run({});
  await run();
  await run();
  const messages = (await db.collection("users/reminder-owner/notifications").get()).docs.map((item) => String(item.get("body")));
  expect(messages.map((body) => body.split(" ")[1]).sort()).toEqual(["COOKING", "PAID"]);
  expect((await db.doc("orders/reminder-unpaid").get()).get("storeReminder")).toBeUndefined();
}, 30_000);
