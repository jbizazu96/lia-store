import {createRequire} from "node:module";
import {resolve} from "node:path";
import {beforeAll, describe, expect, it} from "vitest";

/* These tests write data, so they must never reach a real project. */
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run this test with npm run test:rules, which starts the emulator.");

type Callable = {run: (request: unknown) => Promise<Record<string, unknown>>};
type Row = {id: string; count: number; products: Array<{id: string; name: string; isAvailable: boolean; promotion?: Record<string, unknown> | null}>};

let mutateProduct: Callable;
let getProducts: Callable;
let backgroundTask: (event: unknown) => Promise<void>;

const owner = {auth: {uid: "products-owner", token: {}}};
const change = (data: Record<string, unknown>) => mutateProduct.run({...owner, data});
const productsPage = async () => (await getProducts.run({...owner, data: {mode: "overview"}})).categories as Row[];

beforeAll(async () => {
  const functionsRequire = createRequire(resolve("functions/package.json"));
  functionsRequire("firebase-admin/app").initializeApp({projectId: "demo-lia-store-tests"});
  ({mutateStoreProduct: mutateProduct, getOwnedStoreProducts: getProducts} = await import("../../functions/src/callable/storeProducts") as unknown as Record<string, Callable>);
  backgroundTask = (await import("../../functions/src/triggers/storeProductCategorySummary")).storeProductCategorySummarySync as unknown as typeof backgroundTask;
  const db = functionsRequire("firebase-admin/firestore").getFirestore("default");
  await db.doc("users/products-owner").set({accountType: "store_owner", storeId: "products-store"});
  await db.doc("stores/products-store").set({ownerId: "products-owner", name: "Test store", isApproved: true, onboardingCompleted: true});
  await db.doc("productTaxClassifications/food").set({isActive: true});
  for (const id of ["flour", "drinks"]) {
    await db.doc(`categories/${id}`).set({name: id, allowedTaxCategoryIds: ["food"], defaultTaxCategoryId: "food"});
  }
}, 30_000);

describe("the store's products page after a change", () => {
  it("shows a new name, a new category and an archived product right away", async () => {
    const {productId} = await change({action: "create", product: {name: "Cassava flour", category: "flour", price: 10, stock: 5}});
    /* The summary a real store already has. No background task runs after this, so only the save itself can update the page. */
    await backgroundTask({data: {before: {data: () => undefined}, after: {data: () => ({storeId: "products-store", category: "flour"})}}});
    expect((await productsPage())[0].products[0]).toMatchObject({id: productId, promotion: null});

    /* A product goes on sale through its store's sales, never here. */
    await change({action: "update", productId, product: {name: "Cassava flour 1 kg", promotion: {type: "discount", discountPercentage: 20}}});
    expect((await productsPage())[0].products[0]).toMatchObject({name: "Cassava flour 1 kg", promotion: null});

    await change({action: "bulk_update", productIds: [productId], isAvailable: false});
    expect((await productsPage())[0].products[0].isAvailable).toBe(false);

    await change({action: "update", productId, product: {category: "drinks"}});
    expect((await productsPage()).map((row) => [row.id, row.count])).toEqual([["drinks", 1]]);

    await change({action: "archive", productId});
    expect(await productsPage()).toEqual([]);
  }, 30_000);
});
