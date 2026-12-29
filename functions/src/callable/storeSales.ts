import * as admin from "firebase-admin";
import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall, type CallableRequest} from "firebase-functions/v2/https";
import {writeAdminAuditLog} from "../admin/adminAuditLogService";
import {requireAdminPermission} from "../admin/adminAuthorizationService";
import {cursorDocument, listRows} from "../admin/adminLists";
import {notifyActiveAdministrators} from "../admin/adminNotificationService";
import {storeEvents} from "../events/storeEvents";
import {discountedAmount} from "../payment/pricing/productSale";
import {enforceCallableAbuseProtection} from "../security/callableAbuseProtection";
import {requireStoreWorkspaceAccess} from "../services/store/storeAccessService";
import {isOver, nextDue, putSaleOnProducts, saleLabel, saleReference, STORE_SALE_LIMITS, type Data} from "../services/storeSales";

/*
 * Sales that stores put on their own products. A store's sale is public at
 * once, without LIA's approval; every administrator gets a notice and can
 * turn it off.
 */

if (admin.apps.length === 0) admin.initializeApp();
const db = getFirestore("default");
const SHOWN = 100;
const MOST_PRODUCTS = 2_000;

const record = (value: unknown): Data => value && typeof value === "object" && !Array.isArray(value) ? value as Data : {};
const text = (value: unknown, maximum = 200) => typeof value === "string" ? value.trim().slice(0, maximum) : "";
const refuse = (message: string) => new HttpsError("invalid-argument", message);
const isId = (id: unknown): id is string => typeof id === "string" && /^[\w-]{1,128}$/.test(id);

function saleId(request: CallableRequest): string {
  const id = record(request.data).id;
  if (!isId(id)) throw refuse("Choose a sale.");
  return id;
}

function toClient(id: string, sale: Data) {
  return {
    id,
    name: text(sale.name),
    type: sale.type === "bogo" ? "bogo" : "discount",
    discountPercentage: typeof sale.discountPercentage === "number" ? sale.discountPercentage : null,
    discountAmount: typeof sale.discountAmount === "number" ? sale.discountAmount : null,
    productIds: Array.isArray(sale.productIds) ? sale.productIds : [],
    startsAt: text(sale.startsAt),
    endsAt: text(sale.endsAt) || null,
    stoppedAt: text(sale.stoppedAt) || null,
    news: text(sale.news) || "off",
    newsSentTo: typeof sale.newsSentTo === "number" ? sale.newsSentTo : 0,
  };
}

async function storeAccess(request: CallableRequest, level: "read" | "write") {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to manage sales.");
  const {store} = await requireStoreWorkspaceAccess(request.auth.uid, "products", level);
  await enforceCallableAbuseProtection({
    operation: `store-sales-${level}`,
    uid: request.auth.uid,
    appCheckVerified: Boolean(request.app),
    maximumRequests: level === "read" ? 240 : 40,
    windowSeconds: 600,
  });
  return {store, uid: request.auth.uid};
}

async function ownSale(storeId: string, id: string): Promise<Data> {
  const sale = await saleReference(id).get();
  if (!sale.exists || sale.get("storeId") !== storeId) throw new HttpsError("not-found", "This sale was not found.");
  return sale.data() ?? {};
}

const storeProductsQuery = (storeId: string) => db.collection("products")
  .where("storeId", "==", storeId).where("isArchived", "==", false).limit(MOST_PRODUCTS);

/*
 * The sale a product is in, unless it is over. Promotions from before sales
 * existed have an id like "promotion-…"; a sale simply takes their place.
 */
function currentSaleId(product: FirebaseFirestore.DocumentSnapshot): string | null {
  const promotion = record(product.get("promotion"));
  return isId(promotion.id) && !promotion.id.startsWith("promotion-") && promotion.isActive !== false && !isOver(promotion) ? promotion.id : null;
}

export const getStoreSales = onCall({region: "us-central1"}, async (request) => {
  const {store} = await storeAccess(request, "read");
  const withProducts = record(request.data).products === true;
  const [sales, products, categories] = await Promise.all([
    db.collection("storeSales").where("storeId", "==", store.id).get(),
    withProducts ? storeProductsQuery(store.id).select("name", "price", "imageUrl", "category", "promotion").get() : null,
    withProducts ? db.collection("categories").select("name").get() : null,
  ]);
  return {
    sales: sales.docs.map((sale) => toClient(sale.id, sale.data()))
      .sort((first, second) => second.startsAt.localeCompare(first.startsAt)).slice(0, SHOWN),
    products: (products?.docs ?? []).map((product) => ({
      id: product.id,
      name: text(product.get("name")),
      price: typeof product.get("price") === "number" ? product.get("price") : 0,
      imageUrl: text(product.get("imageUrl"), 2_000),
      category: text(product.get("category")),
      saleId: currentSaleId(product),
    })).sort((first, second) => first.name.localeCompare(second.name)),
    categories: (categories?.docs ?? []).map((category) => ({id: category.id, name: text(category.get("name")) || category.id})),
  };
});

function saleDate(value: unknown, name: string): string | null {
  const input = text(value, 64);
  if (!input) return null;
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) throw refuse(`${name} is not a valid date.`);
  return date.toISOString();
}

function saleInput(value: unknown) {
  const input = record(value);
  const name = text(input.name, STORE_SALE_LIMITS.name);
  if (!name) throw refuse("Give the sale a name.");
  const [least, most] = STORE_SALE_LIMITS.percentage;
  const {discountPercentage, discountAmount, type} = input;
  if (type !== "discount" && type !== "bogo") throw refuse("Choose what customers get.");
  const byPercentage = typeof discountPercentage === "number";
  if (type === "discount" && byPercentage && !(Number.isInteger(discountPercentage) && discountPercentage >= least && discountPercentage <= most)) {
    throw refuse(`Choose a whole number from ${least}% to ${most}%.`);
  }
  const cents = typeof discountAmount === "number" ? Math.round(discountAmount * 100) : 0;
  if (type === "discount" && !byPercentage && !(cents > 0 && cents <= 100_000)) throw refuse("Enter how much is taken off.");
  const productIds = Array.isArray(input.productIds) ? [...new Set(input.productIds.filter(isId))] : [];
  if (!productIds.length) throw refuse("Choose at least one product.");
  if (productIds.length > STORE_SALE_LIMITS.products) throw refuse(`A sale can have up to ${STORE_SALE_LIMITS.products} products.`);
  return {
    name,
    type,
    discountPercentage: type === "discount" && byPercentage ? discountPercentage : null,
    discountAmount: type === "discount" && !byPercentage ? cents / 100 : null,
    productIds,
    startsAt: saleDate(input.startsAt, "The start"),
    endsAt: saleDate(input.endsAt, "The end"),
    tellCustomers: input.tellCustomers === true,
  };
}

export const saveStoreSale = onCall({region: "us-central1", timeoutSeconds: 120, memory: "512MiB"}, async (request) => {
  const {store, uid} = await storeAccess(request, "write");
  const requestedId = record(request.data).id;
  const before = isId(requestedId) ? await ownSale(store.id, requestedId) : null;
  if (before?.stoppedAt) throw new HttpsError("failed-precondition", "LIA turned this sale off. Contact LIA support about it.");
  if (before && isOver(before)) throw new HttpsError("failed-precondition", "This sale is over. Use it again to start a new one.");
  const {tellCustomers, ...input} = saleInput(record(request.data).sale);
  const now = Date.now();
  /* A sale that is on keeps its start. */
  const started = before && Date.parse(text(before.startsAt)) <= now ? text(before.startsAt) : null;
  const startsAt = started ?? input.startsAt ?? new Date(now).toISOString();
  if (input.endsAt && Date.parse(input.endsAt) <= Math.max(now, Date.parse(startsAt))) throw refuse("The end must be after the start, and not in the past.");

  const reference = before && isId(requestedId) ? saleReference(requestedId) : db.collection("storeSales").doc();
  const products = await db.getAll(...input.productIds.map((id) => db.collection("products").doc(id)));
  const own = products.filter((product) => product.exists && product.get("storeId") === store.id && product.get("isArchived") !== true);
  const free = own.filter((product) => [null, reference.id].includes(currentSaleId(product)));
  if (!free.length) throw new HttpsError("failed-precondition", "These products are already in another sale. End that one first, or choose other products.");
  /* A discount in dollars must leave something to pay. */
  const price = (product: FirebaseFirestore.DocumentSnapshot) => Number(product.get("price")) || 0;
  const tooCheap = free.find((product) => input.type === "discount"
    && discountedAmount(price(product), input) >= Math.round(price(product) * 100));
  if (tooCheap) {
    throw new HttpsError("failed-precondition", `${saleLabel(input)} is too much for ${text(tooCheap.get("name"))}, which costs $${price(tooCheap).toFixed(2)}. Leave it out or take off less.`);
  }

  /* Customers are told once. After that, changes stay quiet. */
  const told = before && ["sent", "skipped", "nobody"].includes(text(before.news));
  const sale: Data = {
    ...input,
    productIds: free.map(({id}) => id),
    startsAt,
    storeId: store.id,
    storeName: text(store.get("name")) || "A store",
    news: told ? before.news : tellCustomers ? "waiting" : "off",
    newsSentTo: told ? before.newsSentTo ?? 0 : 0,
    stoppedAt: null,
    cleaned: false,
  };
  await reference.set({
    ...sale,
    dueAt: nextDue(sale, now),
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: uid,
    ...(before ? {} : {createdAt: FieldValue.serverTimestamp(), createdBy: uid}),
  }, {merge: true});
  await putSaleOnProducts(reference.id, store.id, sale);

  /* The store's sale is saved, so a failed notice must not say otherwise. */
  if (!before || saleLabel(before) !== saleLabel(sale)) {
    await notifyActiveAdministrators({
      title: before ? "A store changed its sale" : "A store started a sale",
      body: `${sale.storeName}: ${sale.name}. ${saleLabel(sale)} on ${free.length} ${free.length === 1 ? "product" : "products"}.`,
      type: "product",
      deepLink: `/admin/promotions/stores?sale=${reference.id}`,
      subject: {type: "store-sale", id: reference.id},
    }).catch((error) => console.error("Administrators were not told about a store's sale.", {saleId: reference.id, error}));
  }
  return {id: reference.id, leftOut: input.productIds.length - free.length};
});

/* Ends a sale now. One that never started is deleted. */
export const endStoreSale = onCall({region: "us-central1", timeoutSeconds: 120, memory: "512MiB"}, async (request) => {
  const {store} = await storeAccess(request, "write");
  const id = saleId(request);
  const sale = await ownSale(store.id, id);
  if (sale.stoppedAt) throw new HttpsError("failed-precondition", "LIA already turned this sale off.");
  if (Date.parse(text(sale.startsAt)) > Date.now()) await saleReference(id).delete();
  else if (!isOver(sale)) {
    await saleReference(id).update({
      endsAt: new Date().toISOString(),
      ...(sale.news === "waiting" ? {news: "off"} : {}),
      cleaned: true,
      dueAt: null,
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
  await putSaleOnProducts(id, store.id, null);
  return {success: true};
});

export const getAdminStoreSales = onCall({region: "us-central1"}, async (request) => {
  await requireAdminPermission(request, "promotions");
  const input = record(request.data);
  const search = text(input.search, 120).toLowerCase();
  const status = text(input.status, 20) || "all";
  const now = Date.now();
  const statusOf = (sale: Data) => sale.stoppedAt ? "stopped" : isOver(sale) ? "ended" : Date.parse(text(sale.startsAt)) > now ? "scheduled" : "live";
  /* The sale of the notification that was opened comes first. */
  const openedId = text(input.saleId, 128);
  const saleList = db.collection("storeSales");
  const opened = openedId && !openedId.includes("/") ? await saleList.doc(openedId).get() : null;
  const {documents, nextCursor} = await listRows(
    saleList.orderBy("startsAt", "desc"),
    await cursorDocument(saleList, input.cursor),
    openedId || search || status !== "all" ? (sale) => sale.id !== openedId &&
      (status === "all" || statusOf(sale.data()) === status) &&
      `${text(sale.get("storeName"))} ${text(sale.get("name"))}`.toLowerCase().includes(search) : undefined,
  );
  const sales = [...(opened?.exists && !input.cursor ? [opened as FirebaseFirestore.QueryDocumentSnapshot] : []), ...documents];
  const shown = sales.map((sale) => ({sale, productIds: (sale.get("productIds") as string[] | undefined ?? []).slice(0, 5)}));
  const ids = [...new Set(shown.flatMap(({productIds}) => productIds))];
  const names = new Map((ids.length
    ? await db.getAll(...ids.map((id) => db.collection("products").doc(id)), {fieldMask: ["name"]})
    : []).map((product) => [product.id, text(product.get("name"))]));
  return {sales: shown.map(({sale, productIds}) => ({
    ...toClient(sale.id, sale.data()),
    storeId: text(sale.get("storeId")),
    storeName: text(sale.get("storeName")),
    productNames: productIds.map((id) => names.get(id)).filter(Boolean),
  })), nextCursor};
});

/* An administrator turns a store's sale off, or allows it again. */
export const setAdminStoreSale = onCall({region: "us-central1", timeoutSeconds: 120, memory: "512MiB"}, async (request) => {
  const administrator = await requireAdminPermission(request, "promotions", "write");
  const id = saleId(request);
  const on = record(request.data).on === true;
  const snapshot = await saleReference(id).get();
  if (!snapshot.exists) throw new HttpsError("not-found", "This sale was not found.");
  const before = snapshot.data() ?? {};
  if (Boolean(before.stoppedAt) !== on) return {success: true};
  const change: Data = {
    stoppedAt: on ? null : new Date().toISOString(),
    /* A message that waited for the start is not sent later. */
    ...(before.news === "waiting" ? {news: "off"} : {}),
    cleaned: !on,
  };
  const sale: Data = {...before, ...change};
  const storeId = text(sale.storeId);
  if (on && !isOver(sale)) {
    /* Meanwhile the store may have put a product in another sale. */
    const products = await db.getAll(...(sale.productIds as string[]).map((productId) => db.collection("products").doc(productId)));
    change.productIds = sale.productIds = products
      .filter((product) => product.exists && [null, id].includes(currentSaleId(product))).map((product) => product.id);
  }
  await snapshot.ref.update({...change, dueAt: on ? nextDue(sale) : null, updatedAt: FieldValue.serverTimestamp()});
  await putSaleOnProducts(id, storeId, sale);
  await writeAdminAuditLog(administrator, {action: on ? "store_sale.allowed" : "store_sale.stopped", targetType: "storeSale", targetId: id, details: {storeId, name: text(sale.name)}});
  const ownerId = text((await db.collection("stores").doc(storeId).get()).get("ownerId"));
  if (ownerId) {
    await storeEvents.saleChanged(ownerId, text(sale.name), on)
      .catch((error) => console.error("A store was not told about its sale.", {saleId: id, error}));
  }
  return {success: true};
});
