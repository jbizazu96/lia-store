import {createRequire} from "node:module";
import {resolve} from "node:path";
import {beforeAll, describe, expect, it, vi} from "vitest";

/* These tests write data, so they must never reach a real project. */
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run this test with npm run test:rules, which starts the emulator.");

type Row = {id: string} & Record<string, unknown>;
type Callable = {run: (request: unknown) => Promise<unknown>};
const administrator = {auth: {uid: "lists-admin", token: {email: "lists@example.com", email_verified: true}}};
const calls: Record<string, Callable> = {};
const ask = async <T>(name: string, data: Record<string, unknown> = {}) => await calls[name].run({...administrator, data}) as T;
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

/** Every page of a list, one after another. */
async function pages(name: string, key: string, data: Record<string, unknown>) {
  const found: string[][] = [];
  let cursor: string | null = null;
  do {
    const page: Record<string, unknown> = await ask(name, {...data, ...(cursor ? {cursor} : {})});
    found.push((page[key] as Row[]).map(({id}) => id));
    cursor = page.nextCursor as string | null;
  } while (cursor && found.length < 20);
  return found;
}
const orders = async (data: Record<string, unknown>) => (await pages("getAdminOrders", "orders", data)).flat();
const money = async (data: Record<string, unknown>) => (await pages("getAdminMoneyRecords", "records", data)).flat().sort();

beforeAll(async () => {
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  const functionsRequire = createRequire(resolve("functions/package.json"));
  const app = functionsRequire("firebase-admin/app");
  if (!app.getApps().length) app.initializeApp({projectId: "demo-lia-store-tests"});
  const db: import("firebase-admin/firestore").Firestore = functionsRequire("firebase-admin/firestore").getFirestore("default");
  const {createCatalogSearchTokens} = await import("../../functions/src/services/catalog/catalogSearchTokens");
  for (const callables of [
    await import("../../functions/src/callable/adminOrderOperations"), await import("../../functions/src/callable/adminFinancialOperations"),
    await import("../../functions/src/callable/adminCustomerManagement"), await import("../../functions/src/callable/adminNotifications"),
    await import("../../functions/src/callable/adminOperations"), await import("../../functions/src/callable/adminWorkspace"),
    await import("../../functions/src/callable/adminAuditLogs"),
  ]) Object.assign(calls, callables);

  /* Other tests may run first, and these count everything there is. */
  for (const collection of await db.listCollections()) await db.recursiveDelete(collection);

  const batch = db.batch();
  const put = (path: string, data: Record<string, unknown>) => batch.set(db.doc(path), data);
  put("admins/lists-admin", {email: "lists@example.com", role: "master_admin", isActive: true, permissions: {}});
  put("stores/lists-open", {name: "Zebra Market", ownerId: "o1", status: "approved"});
  put("storePublicProfiles/lists-open", {name: "Zebra Market", searchTokens: createCatalogSearchTokens(["Zebra Market"])});
  put("stores/lists-closed", {name: "Quiet Corner", ownerId: "o2", status: "suspended"});
  put("drivers/lists-driver", {firstName: "Wendell", lastName: "Vance", status: "approved"});
  const order = (id: string, days: number, data: Record<string, unknown> = {}) => {
    const customer = (data.customer ?? {name: "Liana Moss", email: "liana@example.com"}) as {name: string; email: string};
    put(`orders/${id}`, {
      orderNumber: `LIA-900-${id}`, status: "completed", checkoutStatus: "confirmed", createdAt: daysAgo(days),
      store: {id: "lists-open", name: "Zebra Market"}, ...data, customer,
      storeSearchTokens: createCatalogSearchTokens([id, `LIA-900-${id}`, customer.name, customer.email]),
    });
  };
  for (let index = 0; index < 20; index += 1) order(`many${String(index).padStart(2, "0")}`, 100 + index);
  order("walter", 1, {customer: {name: "Walter Finch", email: "finch@example.com"}, status: "picked_up", store: {id: "lists-closed", name: "Quiet Corner"}, delivery: {driverId: "lists-driver", driverName: "Wendell Vance"}});
  order("unsent", 2, {status: "accepted", shipday: {status: "creation_failed"}});
  order("nodriver", 3, {status: "preparing", shipday: {orderId: "77", status: "pending"}});
  order("unpaid", 0, {checkoutStatus: "awaiting_payment", status: "pending"});
  order("waiting", 4, {status: "pending", customer: {name: "Nia Cole", email: "nia@example.com"}, store: {id: "lists-other", name: "Other Shop"}});
  put("refundClaims/home-claim", {status: "pending_review", createdAt: daysAgo(1)});
  put("refundClaims/home-done", {status: "approved", createdAt: daysAgo(1)});
  ["open", "in_review", "responded", "resolved"].forEach((status) => put(`accountSupportRequests/home-${status}`, {status, createdAt: daysAgo(1)}));

  const old = daysAgo(3).toISOString(); const fresh = new Date().toISOString();
  put("paymentTransfers/walter_store", {orderId: "walter", recipient: {type: "store", id: "lists-closed"}, amount: 900, status: "completed", updatedAt: fresh, completedAt: fresh});
  put("paymentTransfers/walter_driver", {orderId: "walter", recipient: {type: "driver", id: "lists-driver"}, amount: 300, status: "eligible", updatedAt: old});
  put("paymentTransfers/unsent_store", {orderId: "unsent", recipient: {type: "store", id: "lists-open"}, amount: 100, status: "eligible", updatedAt: fresh});
  for (let index = 0; index < 20; index += 1) put(`paymentTransfers/many${index}`, {orderId: `many${String(index).padStart(2, "0")}`, recipient: {type: "store", id: "lists-open"}, amount: 10, status: "failed", updatedAt: old});
  put("paymentRefunds/refund", {orderId: "walter", status: "failed", allocation: {totalAmount: 500}, updatedAt: old});
  put("paymentLedger/walter_a", {orderId: "walter", event: "allocation_created", amount: 1500, metadata: {platformRevenue: 300, storeAmount: 900, driverAmount: 300}, createdAt: `${old.slice(0, 10)}T12:00:00.000Z`});
  put("paymentLedger/many_a", {orderId: "many00", event: "allocation_created", amount: 1000, metadata: {platformRevenue: 200}, createdAt: daysAgo(100).toISOString()});

  const customer = (id: string, displayName: string, days: number, data = {}) => put(`users/${id}`, {accountType: "customer", displayName, email: `${id}@example.com`, phone: "(615) 555 - 0100", isActive: true, createdAt: daysAgo(days), ...data});
  for (let index = 0; index < 17; index += 1) customer(`person${index}`, "Plain Person", 10 + index, {phone: "(615) 555 - 0199"});
  customer("finch", "Walter Finch", 1);
  customer("lostone", "Finchley Lost", 2, {isActive: false, phone: ""});
  put("users/finch-store", {accountType: "store_owner", displayName: "Finch Owner", createdAt: daysAgo(1)});
  for (let index = 0; index < 18; index += 1) put(`admins/lists-admin/notifications/n${index}`, {title: "News", read: index % 2 === 0, createdAt: daysAgo(index)});
  for (let index = 0; index < 18; index += 1) put(`adminAuditLogs/log${index}`, {action: index === 17 ? "store_suspended" : "settings_saved", actor: {email: "lists@example.com"}, target: {type: "x", id: "y"}, createdAt: daysAgo(400 + index)});
  /* Stores and drivers who join. */
  const checked = (reviewStatus: string) => ({reviewStatus});
  const store = (id: string, name: string, days: number, review: string, data = {}) => put(`stores/${id}`, {
    name, ownerId: id, status: "pending_review", onboardingCompleted: true, submittedAt: daysAgo(days), storeKind: "grocery",
    merchantAgreementAcceptance: {accepted: true, version: "lia-merchant-agreement-v1", acceptedByUid: id},
    owner: {photoIdUrl: "x", photoIdReview: checked(review)},
    ...Object.fromEntries(["logo", "banner", "storeFront", "storeInside"].flatMap((key) => [[`${key}Url`, "x"], [`${key}Review`, checked(review)]])), ...data,
  });
  store("join-new", "New Shop", 1, "pending");
  store("join-ready", "Ready Shop", 5, "approved");
  store("join-fix", "Fix Shop", 9, "rejected");
  store("join-draft", "Draft Shop", 0, "pending", {onboardingCompleted: false, submittedAt: null, status: "draft"});
  store("join-b", "Banana Shop", 20, "approved", {status: "approved", isApproved: true, isActive: true});
  store("join-a", "Apple Shop", 30, "approved", {status: "approved", isApproved: true});
  store("join-changed", "Changed Shop", 3, "approved", {status: "approved", isApproved: true, logoReview: checked("pending")});
  put("orderZoneRequests/area-late", {customerId: "finch", customerName: "Walter Finch", requestedStoreCity: "MEMPHIS", status: "pending_review", createdAt: daysAgo(4)});
  put("orderZoneRequests/area-new", {customerId: "person1", customerName: "Plain Person", requestedStoreCity: "MEMPHIS", status: "pending_review", createdAt: daysAgo(1)});
  put("orderZoneRequests/area-done", {customerId: "person2", status: "approved", createdAt: daysAgo(9)});
  await batch.commit();
}, 60_000);

describe("admin orders", () => {
  it("gives 15 at a time, and never an order nobody paid", async () => {
    const all = await pages("getAdminOrders", "orders", {status: "all"});
    expect(all[0]).toHaveLength(15);
    expect(all.flat().slice(0, 3)).toEqual(["walter", "unsent", "nodriver"]);
    expect(new Set(all.flat()).size).toBe(all.flat().length);
    expect(all.flat()).not.toContain("unpaid");
  });
  it("finds orders by number, customer, store and driver", async () => {
    expect(await orders({search: "lia-900-walter"})).toEqual(["walter"]);
    expect(await orders({search: "UNSENT", searchBy: "order"})).toEqual(["unsent"]);
    expect(await orders({search: "finch", searchBy: "customer"})).toEqual(["walter"]);
    /* Every order number starts with LIA, so it must not match a customer search. */
    expect(await orders({search: "lia", searchBy: "customer"})).not.toContain("walter");
    expect(await orders({search: "quiet corner", searchBy: "store"})).toEqual(["walter"]);
    expect(await orders({search: "zebra", searchBy: "store"})).toHaveLength(22);
    expect(await orders({search: "wendell v", searchBy: "driver"})).toEqual(["walter"]);
    expect(await orders({search: "vance", searchBy: "driver"})).toEqual(["walter"]);
    expect(await orders({search: "nobody", searchBy: "store"})).toEqual([]);
  });
  it("filters by status and problem, also in a search", async () => {
    expect(await orders({status: "out_for_delivery"})).toEqual(["walter"]);
    expect(await orders({exception: "shipday_failed"})).toEqual(["unsent"]);
    expect(await orders({exception: "no_driver"})).toEqual(["nodriver"]);
    expect(await orders({search: "zebra", searchBy: "store", status: "accepted"})).toEqual(["unsent"]);
  });
});

describe("admin money", () => {
  it("opens with problems only, and adds up when asked", async () => {
    expect(await ask("getAdminFinanceOverview")).toEqual({problems: {failedPayouts: 20, stuckPayouts: 1, failedRefunds: 1, stuckRefunds: 0}});
    expect(await ask("getAdminFinanceOverview", {totals: true})).toEqual({totals: {sentAmount: 900, waitingAmount: 400}});
  });
  it("filters and pages", async () => {
    expect((await pages("getAdminMoneyRecords", "records", {view: "payouts", status: "failed"})).map((page) => page.length)).toEqual([15, 5]);
    expect(await money({view: "payouts", status: "stuck"})).toEqual(["walter_driver"]);
    expect(await money({view: "payouts", status: "waiting"})).toEqual(["unsent_store"]);
    expect(await money({view: "refunds", status: "failed"})).toEqual(["refund"]);
  });
  it("finds the money of the orders a search finds", async () => {
    expect(await money({view: "payouts", search: "finch", searchBy: "customer"})).toEqual(["walter_driver", "walter_store"]);
    expect(await money({view: "payouts", search: "wendell", searchBy: "driver"})).toEqual(["walter_driver"]);
    expect(await money({view: "payouts", search: "finch", searchBy: "customer", status: "stuck"})).toEqual(["walter_driver"]);
    expect(await money({view: "refunds", search: "quiet", searchBy: "store"})).toEqual(["refund"]);
    const found = await pages("getAdminMoneyRecords", "records", {view: "payouts", search: "zebra", searchBy: "store"});
    expect(found[0]).toHaveLength(15);
    expect(new Set(found.flat()).size).toBe(21);
  });
  it("counts revenue for the chosen days, and the daily check finds that day's payments", async () => {
    const orderCount = async (days: number) => (await ask<{window: {allocationCount: number}}>("getAdminLiaFinanceReport", {days})).window.allocationCount;
    expect([await orderCount(30), await orderCount(0)]).toEqual([1, 2]);
    const {report} = await ask<{report: Record<string, unknown>}>("runAdminDailyFinancialReconciliation", {date: daysAgo(3).toISOString().slice(0, 10)});
    expect(report).toMatchObject({orderCount: 1, expectedTransfers: 1200, discrepancyAmount: 300});
  });
});

describe("other admin lists", () => {
  it("finds customers quickly, then looks through the rest", async () => {
    expect((await pages("getAdminCustomers", "customers", {}))[0]).toHaveLength(15);
    expect(await pages("getAdminCustomers", "customers", {search: "walter"})).toEqual([["finch"], ["finch"]]);
    expect((await pages("getAdminCustomers", "customers", {search: "615-555-0100"}))[0]).toEqual(["finch"]);
    /* A store owner with that name is not a customer. */
    expect(new Set((await pages("getAdminCustomers", "customers", {search: "finch"})).flat())).toEqual(new Set(["finch", "lostone"]));
    expect((await pages("getAdminCustomers", "customers", {status: "suspended"})).flat()).toEqual(["lostone"]);
  });
  it("finds stores and drivers in every status", async () => {
    expect((await ask<{applications: Row[]}>("getAdminStoreApplications", {search: "quiet"})).applications).toMatchObject([{id: "lists-closed", status: "suspended"}]);
    expect((await pages("getAdminStoreApplications", "applications", {status: "suspended"})).flat()).toContain("lists-closed");
    expect((await ask<{applications: Row[]}>("getAdminDriverApplications", {search: "Vance"})).applications).toMatchObject([{id: "lists-driver"}]);
  });
  it("puts stores LIA must look at first, the longest wait leading", async () => {
    const {applications} = await ask<{applications: Row[]}>("getAdminStoreApplications");
    const joining = applications.filter(({id}) => id.startsWith("join-"));
    expect(joining.map(({id, step}) => [id, step])).toEqual([["join-ready", "approve"], ["join-changed", "check"], ["join-new", "check"], ["join-fix", "documents"], ["join-draft", "unsent"]]);
  });
  it("lists approved stores by name, and only those", async () => {
    expect((await pages("getAdminStoreApplications", "applications", {status: "approved"})).flat()).toEqual(["join-a", "join-b"]);
  });
  it("lists customers who wait to order from another area", async () => {
    expect((await ask<{requests: Row[]}>("getAdminAreaRequests")).requests.map(({id}) => id)).toEqual(["area-late", "area-new"]);
  });
  it("pages notifications, and counts without reading them", async () => {
    expect((await pages("getAdminNotifications", "notifications", {})).map((page) => page.length)).toEqual([15, 3]);
    expect((await pages("getAdminNotifications", "notifications", {unreadOnly: true})).flat()).toHaveLength(9);
    expect(await ask("getAdminNotifications", {countOnly: true})).toEqual({notifications: [], unreadCount: 9, nextCursor: null});
  });
  it("counts what waits and the orders under way, without unpaid ones", async () => {
    const {reviewQueue} = await ask<{reviewQueue: Record<string, number>}>("getAdminWorkspaceOverview", {part: "queue"});
    expect(reviewQueue).toMatchObject({failedTransfers: 20, failedRefunds: 1, refundClaims: 1, supportRequests: 2, areaRequests: 2});
    const home = await ask<{totals: Record<string, number>; orders: Record<string, number>}>("getAdminWorkspaceOverview", {part: "home"});
    expect(home.orders).toEqual({pending: 1, accepted: 1, preparing: 1, ready_for_pickup: 0, out_for_delivery: 0});
    expect(home.totals.orders).toBe(24);
  });

  it("searches the whole activity log", async () => {
    expect((await pages("getAdminAuditLogs", "logs", {search: "store_suspended"})).flat()).toEqual(["log17"]);
  });
});
