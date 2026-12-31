import {createRequire} from "node:module";
import {resolve} from "node:path";
import {expect, it, vi} from "vitest";

/* This test writes data, so it must never reach a real project. */
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run this test with npm run test:rules, which starts the emulator.");

it("sends an order to Shipday when it is being prepared and marks it ready for the driver", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.stubEnv("SHIPDAY_API_KEY", "test");
  vi.stubEnv("SHIPDAY_API_URL", "https://shipday.test");
  const functionsRequire = createRequire(resolve("functions/package.json"));
  const app = functionsRequire("firebase-admin/app");
  if (!app.getApps().length) app.initializeApp({projectId: "demo-lia-store-tests"});
  const {getFirestore, Timestamp} = functionsRequire("firebase-admin/firestore") as typeof import("firebase-admin/firestore");
  const {shipdayFulfillmentService: service} = await import("../../functions/src/orders/shipdayFulfillmentService");
  const db = getFirestore("default");

  const atShipday = new Map<string, number>();
  let calls: string[] = [];
  let loseAnswer = false;
  const realFetch = globalThis.fetch;
  vi.stubGlobal("fetch", async (url: string | URL | Request, init?: RequestInit) => {
    if (!String(url).startsWith("https://shipday.test")) return realFetch(url, init);
    const method = init?.method ?? "GET";
    calls.push(method);
    if (method === "POST") {
      const {orderNumber} = JSON.parse(String(init?.body)) as {orderNumber: string};
      atShipday.set(orderNumber, 700 + atShipday.size);
      if (loseAnswer) throw new Error("The connection was lost.");
      return Response.json({orderId: atShipday.get(orderNumber)});
    }
    if (method === "PUT") return new Response(null, {status: 202});
    const id = atShipday.get(String(url).split("/").pop()!);
    return Response.json(id ? [{orderId: id}] : []);
  });

  const order = (id: string, status: string, hoursAgo = 0, more = {}) => db.doc(`orders/${id}`).set({
    orderNumber: id, status, checkoutStatus: "confirmed", fulfillmentType: "delivery", payment: {status: "paid"},
    customer: {name: "Ada"}, store: {name: "Store"}, delivery: {}, pricing: {deliveryFee: 5, tax: 0, tip: 0, total: 20},
    statusHistory: [{status, timestamp: Timestamp.fromMillis(Date.now() - hoursAgo * 60 * 60_000)}], ...more,
  });
  const shipday = async (id: string) => (await db.doc(`orders/${id}`).get()).get("shipday");

  for (const status of ["pending", "accepted"]) {
    await order("ship-early", status);
    await expect(service.createShipdayFulfillment("ship-early")).rejects.toMatchObject({code: "ORDER_NOT_PREPARING"});
  }
  expect(calls).toEqual([]);

  await order("ship-ready", "preparing");
  expect((await service.createShipdayFulfillment("ship-ready")).created).toBe(true);
  expect(await shipday("ship-ready")).toMatchObject({orderId: "700", active: true, readyToPickup: false});
  await expect(service.markReadyForDriver("ship-ready")).rejects.toMatchObject({code: "ORDER_NOT_READY_FOR_PICKUP"});
  expect(calls).toEqual(["POST"]);
  await db.doc("orders/ship-ready").update({status: "ready_for_pickup"});
  expect((await service.markReadyForDriver("ship-ready")).updated).toBe(true);
  expect((await service.markReadyForDriver("ship-ready")).updated).toBe(false);
  expect(await shipday("ship-ready")).toMatchObject({orderId: "700", readyToPickup: true});
  expect(calls).toEqual(["POST", "PUT"]);

  /* Shipday took the order, but its answer never came back: no second delivery. */
  calls = [];
  loseAnswer = true;
  await order("ship-lost", "preparing");
  await expect(service.createShipdayFulfillment("ship-lost")).rejects.toMatchObject({code: "SHIPDAY_CREATE_FAILED"});
  loseAnswer = false;
  await Promise.all([
    order("ship-old", "ready_for_pickup", 3),
    order("ship-pickup", "ready_for_pickup", 0, {fulfillmentType: "pickup"}),
    order("ship-early", "accepted"),
  ]);
  await service.sendWaitingOrders();
  await service.sendWaitingOrders();
  expect(calls).toEqual(["POST", "GET"]);
  await order("ship-lost", "ready_for_pickup", 0, {shipday: await shipday("ship-lost")});
  await service.sendWaitingOrders();
  await service.sendWaitingOrders();
  expect(calls).toEqual(["POST", "GET", "PUT"]);
  expect(await shipday("ship-lost")).toMatchObject({orderId: "701", readyToPickup: true});
  expect(await shipday("ship-old")).toBeUndefined();
}, 30_000);
