import {createRequire} from "node:module";
import {resolve} from "node:path";
import {beforeAll, describe, expect, it, vi} from "vitest";

/* These tests write data, so they must never reach a real project. */
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run this test with npm run test:rules, which starts the emulator.");

type Callable = {run: (request: unknown) => Promise<Record<string, never>>};
type Db = import("firebase-admin/firestore").Firestore;
let db: Db;
let sales: Record<"saveStoreSale" | "endStoreSale" | "getStoreSales" | "getAdminStoreSales" | "setAdminStoreSale", Callable>;
let preview: Callable;
let products: Callable;
let runDueStoreSales: () => Promise<void>;

const owner = {auth: {uid: "sales-owner", token: {}}};
const administrator = {auth: {uid: "sales-admin", token: {email: "admin@example.com", email_verified: true}}};
const save = (sale: Record<string, unknown>, id?: string) => sales.saveStoreSale.run({...owner, data: {id, sale: {
  name: "Weekend sale", type: "discount", discountPercentage: 20, discountAmount: null, startsAt: null, endsAt: null, tellCustomers: false, ...sale,
}}}) as unknown as Promise<{id: string; leftOut: number}>;
const promotionOf = async (id: string) => (await db.doc(`products/${id}`).get()).get("promotion");
const shownPromotion = async (id: string) => (await db.doc(`productPublicProfiles/${id}`).get()).get("promotion");
const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
const messagesOf = async (uid: string) => (await db.collection(`users/${uid}/notifications`).get()).docs.map((item) => item.data());

/* Brings a sale's next moment to now, as if the time had come. */
async function due(id: string, change: Record<string, unknown> = {}) {
  await db.doc(`storeSales/${id}`).update({dueAt: new Date(Date.now() - 1_000), ...change});
  await runDueStoreSales();
}

beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const functionsRequire = createRequire(resolve("functions/package.json"));
  const app = functionsRequire("firebase-admin/app");
  if (!app.getApps().length) app.initializeApp({projectId: "demo-lia-store-tests"});
  sales = await import("../../functions/src/callable/storeSales") as unknown as typeof sales;
  const catalog = await import("../../functions/src/callable/customerStoreProducts");
  preview = catalog.getCustomerStoreProductPreview as unknown as Callable;
  products = catalog.getCustomerStoreProducts as unknown as Callable;
  ({runDueStoreSales} = await import("../../functions/src/services/storeSales"));
  db = functionsRequire("firebase-admin/firestore").getFirestore("default");
  const customer = (latitude: number, extra = {}) => ({accountType: "customer", defaultAddress: {latitude, longitude: -90}, ...extra});
  const product = (price: number, extra = {}) => ({storeId: "sales-store", category: "food", price, stock: 9, isAvailable: true, isArchived: false, imageStatus: "ready", taxCategoryId: "food", nameSearch: "x", ...extra});
  await Promise.all(Object.entries({
    "users/sales-owner": {accountType: "store_owner", storeId: "sales-store"},
    "stores/sales-store": {ownerId: "sales-owner", name: "Mama Market", isApproved: true, isActive: true, onboardingCompleted: true, stripeIsReady: true, latitude: 41, longitude: -90,
      address: "1 Main St", city: "Marion", state: "IA", zip: "52302", phone: "5550100", stripeAccountId: "acct_test", stripeTransfersEnabled: true, stripeConnectApiVersion: "v2"},
    "productTaxClassifications/food": {isActive: true, stripeTaxCode: "txcd_40060003"},
    "storePublicProfiles/sales-store": {name: "Mama Market", isApproved: true, isActive: true},
    "categories/food": {name: "Food"},
    "admins/sales-admin": {uid: "sales-admin", email: "admin@example.com", isActive: true, role: "master_admin"},
    "settings/marketplacePayment": {
      maxRadiusMiles: 10, baseDeliveryFeeCents: 300, baseDistanceMiles: 2, costPerMileCents: 100, peakSurchargeEnabled: false, peakSurchargeCents: 0,
      freeDeliveryMinimumCents: 15000, serviceFeeRate: 0.05, minimumServiceFeeCents: 100, maximumServiceFeeCents: 500,
      defaultMinimumOrderCents: 0, freeDeliveryDriverIncentiveWithoutTipCents: 0, freeDeliveryDriverIncentiveWithTipCents: 0,
    },
    "users/sales-near": customer(41.02),
    "users/sales-far": customer(42),
    "users/sales-suspended": customer(41, {isActive: false}),
    "users/sales-no-address": {accountType: "customer"},
    "products/rice": product(10, {name: "Rice"}),
    "products/salt": product(2, {name: "Salt"}),
    "products/oil": product(8, {name: "Oil", promotion: {id: "promotion-123", type: "discount", discountPercentage: 5, isActive: true}}),
    "products/foreign": product(8, {name: "Foreign", storeId: "another-store"}),
  }).map(([path, data]) => db.doc(path).set(data)));
}, 30_000);

describe("a store's sale", () => {
  it("goes on its products at once, tells administrators and customers nearby one time, and ends", async () => {
    const {id, leftOut} = await save({productIds: ["rice", "salt", "foreign"], tellCustomers: true, endsAt: inDays(2)});
    expect(leftOut).toBe(1);
    expect(await promotionOf("rice")).toMatchObject({id, type: "discount", discountPercentage: 20});
    expect(await shownPromotion("salt")).toMatchObject({id});
    expect(await promotionOf("foreign")).toBeUndefined();
    const notices = (await db.collection("admins/sales-admin/notifications").get()).docs.map((item) => item.data());
    expect(notices).toMatchObject([{title: "A store started a sale", body: "Mama Market: Weekend sale. 20% off on 2 products.", deepLink: `/admin/promotions/stores?sale=${id}`}]);

    const shown = await preview.run({data: {storeId: "sales-store"}}) as unknown as {onSale: {id: string}[]};
    expect(shown.onSale.map((item) => item.id).sort()).toEqual(["rice", "salt"]);
    /* The whole sale, page by page. */
    const page = (cursor?: unknown) => products.run({data: {storeId: "sales-store", onSale: true, pageSize: 1, cursor}}) as unknown as
      Promise<{products: {id: string}[]; hasMore: boolean; nextCursor: unknown}>;
    const seen: string[] = [];
    let next = await page();
    for (; next.hasMore; next = await page(next.nextCursor)) seen.push(...next.products.map((item) => item.id));
    expect([...seen, ...next.products.map((item) => item.id)]).toEqual(["rice", "salt"]);

    /* The store has a few minutes before customers are told. */
    await runDueStoreSales();
    expect(await messagesOf("sales-near")).toEqual([]);
    await due(id);
    await due(id);
    expect(await messagesOf("sales-near")).toMatchObject([{title: "Weekend sale at Mama Market", body: "20% off on 2 products.", deepLink: "/store/sales-store"}]);
    for (const uid of ["sales-far", "sales-suspended", "sales-no-address"]) expect(await messagesOf(uid)).toEqual([]);
    expect((await db.doc(`storeSales/${id}`).get()).data()).toMatchObject({news: "sent", newsSentTo: 1});

    await due(id, {endsAt: inDays(-1)});
    expect(await promotionOf("rice")).toBeNull();
    expect(await shownPromotion("rice")).toBeNull();
    expect((await db.doc(`storeSales/${id}`).get()).data()).toMatchObject({cleaned: true, dueAt: null});
  }, 30_000);

  it("sends no second message within a week", async () => {
    const {id} = await save({productIds: ["oil"], tellCustomers: true});
    await due(id);
    expect(await messagesOf("sales-near")).toHaveLength(1);
    expect((await db.doc(`storeSales/${id}`).get()).get("news")).toBe("skipped");
    await sales.endStoreSale.run({...owner, data: {id}});
    expect(await promotionOf("oil")).toBeNull();
  }, 30_000);

  it("keeps a product in one sale, and changes and deletes a planned one", async () => {
    const {id} = await save({productIds: ["rice", "salt"], startsAt: inDays(1), type: "bogo", discountPercentage: null});
    const onSale = await preview.run({data: {storeId: "sales-store"}}) as unknown as {onSale: unknown[]};
    expect(onSale.onSale).toEqual([]);
    const other = await save({name: "Other", productIds: ["rice", "oil"]});
    expect(other.leftOut).toBe(1);
    expect(await promotionOf("rice")).toMatchObject({id});
    await expect(save({productIds: ["rice"]})).rejects.toThrow("already in another sale");
    await save({productIds: ["salt"], startsAt: inDays(1), type: "bogo", discountPercentage: null}, id);
    expect(await promotionOf("rice")).toBeNull();
    await sales.endStoreSale.run({...owner, data: {id}});
    expect(await promotionOf("salt")).toBeNull();
    expect((await db.doc(`storeSales/${id}`).get()).exists).toBe(false);
    await sales.endStoreSale.run({...owner, data: {id: other.id}});
  }, 30_000);

  it("charges for one when a customer buys two, and the full price once it is over", async () => {
    const {checkoutDataService} = await import("../../functions/src/payment/checkout/checkoutDataService");
    const checkout = (quantity: number) => checkoutDataService.loadTrustedCheckoutData("sales-store", [{productId: "salt", quantity}] as never);
    const {id} = await save({productIds: ["salt"], type: "bogo", discountPercentage: null});
    expect(await checkout(3)).toMatchObject({subtotalAmount: 400, items: [{quantity: 3, freeQuantity: 1, unitPriceAmount: 200, lineTotalAmount: 400}]});
    await sales.endStoreSale.run({...owner, data: {id}});
    expect((await checkout(2)).subtotalAmount).toBe(400);
  }, 30_000);

  it("refuses what can't be right", async () => {
    await expect(save({productIds: ["rice", "salt"], discountPercentage: null, discountAmount: 2})).rejects.toThrow("$2.00 off is too much for Salt, which costs $2.00.");
    await expect(save({productIds: ["rice"], discountPercentage: 95})).rejects.toThrow("from 5% to 90%");
    await expect(save({productIds: ["rice"], endsAt: inDays(-1)})).rejects.toThrow("The end must be after the start");
    await expect(save({productIds: ["rice"], type: "free_shipping"})).rejects.toThrow("Choose what customers get.");
    await expect(save({productIds: []})).rejects.toThrow("Choose at least one product.");
    await expect(sales.saveStoreSale.run({auth: {uid: "sales-near", token: {}}, data: {}})).rejects.toThrow();
    await expect(sales.getAdminStoreSales.run({...owner, data: {}})).rejects.toThrow();
  }, 30_000);

  it("can be turned off by an administrator, and the store can't turn it on again", async () => {
    const {id} = await save({productIds: ["rice"]});
    const {sales: listed} = await sales.getAdminStoreSales.run({...administrator, data: {}}) as unknown as {sales: Record<string, unknown>[]};
    expect(listed.find((sale) => sale.id === id)).toMatchObject({storeName: "Mama Market", productNames: ["Rice"], stoppedAt: null});
    await sales.setAdminStoreSale.run({...administrator, data: {id, on: false}});
    expect(await promotionOf("rice")).toBeNull();
    expect(await messagesOf("sales-owner")).toMatchObject([{title: "LIA turned off your sale"}]);
    await expect(save({productIds: ["rice"]}, id)).rejects.toThrow("LIA turned this sale off");
    await sales.setAdminStoreSale.run({...administrator, data: {id, on: true}});
    expect(await promotionOf("rice")).toMatchObject({id});
  }, 30_000);
});
