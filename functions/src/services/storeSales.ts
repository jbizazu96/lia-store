import * as admin from "firebase-admin";
import {FieldPath, FieldValue, getFirestore, Timestamp} from "firebase-admin/firestore";
import {resolveStoreAudience} from "./storeAudience";
import {customerStoreEvents} from "../events/customerStoreEvents";
import {synchronizeProductPublicProfile} from "../triggers/productPublicProfileSync";
import {refreshProductCategorySummaries} from "../triggers/storeProductCategorySummary";

if (admin.apps.length === 0) admin.initializeApp();
const db = getFirestore("default");

/*
 * A store's sale lives in storeSales/{id}. Its products carry a copy as
 * `promotion` with the sale's id and dates, which prices and checkout read.
 * `dueAt` is when the minute timer has to look at it next.
 */

/* The same as in shared/types/storeSale.ts; a test compares them. */
export const STORE_SALE_LIMITS = {name: 60, products: 300, percentage: [5, 90], newsEveryDays: 7} as const;
/* The store has this long to fix a mistake before customers are told. */
const NEWS_DELAY_MS = 5 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
const WRITES_AT_ONCE = 400;
const PROFILES_AT_ONCE = 40;

export type Data = Record<string, unknown>;
export const saleReference = (id: string) => db.collection("storeSales").doc(id);

const words = (value: unknown) => typeof value === "string" ? value : "";
const time = (value: unknown) => typeof value === "string" && value ? Date.parse(value) : null;

/* Turned off by LIA, or past its end. */
export function isOver(sale: Data, now = Date.now()): boolean {
  const endsAt = time(sale.endsAt);
  return Boolean(sale.stoppedAt) || (endsAt !== null && endsAt <= now);
}

/* When the timer has something to do: tell customers, then clean up after the end. */
export function nextDue(sale: Data, now = Date.now()): Timestamp | null {
  if (sale.cleaned === true) return null;
  const startsAt = time(sale.startsAt) ?? now;
  const endsAt = time(sale.endsAt);
  const news = sale.news === "waiting" && !sale.stoppedAt ? Math.max(startsAt, now + NEWS_DELAY_MS) : null;
  const moments = [news, endsAt].filter((moment): moment is number => moment !== null);
  return moments.length ? Timestamp.fromMillis(Math.min(...moments)) : null;
}

export function saleLabel(sale: Data): string {
  if (sale.type === "bogo") return "Buy 1, get 1 free";
  return typeof sale.discountPercentage === "number"
    ? `${sale.discountPercentage}% off`
    : `$${Number(sale.discountAmount).toFixed(2)} off`;
}

function productPromotion(id: string, sale: Data): Data {
  return {
    id,
    title: words(sale.name),
    description: "",
    imageUrl: "",
    type: sale.type,
    isActive: true,
    startsAt: sale.startsAt ?? null,
    endsAt: sale.endsAt ?? null,
    ...(typeof sale.discountPercentage === "number" ? {discountPercentage: sale.discountPercentage} : {}),
    ...(typeof sale.discountAmount === "number" ? {discountAmount: sale.discountAmount} : {}),
  };
}

async function inGroups<T>(items: T[], size: number, run: (group: T[]) => Promise<unknown>): Promise<void> {
  for (let start = 0; start < items.length; start += size) await run(items.slice(start, start + size));
}

/*
 * Puts the sale on its products and takes it off the others. Null takes it
 * off all. The pages customers see are changed before this returns.
 */
export async function putSaleOnProducts(id: string, storeId: string, sale: Data | null): Promise<void> {
  const chosen = new Set(sale && !isOver(sale) && Array.isArray(sale.productIds) ? sale.productIds as string[] : []);
  const [before, now] = await Promise.all([
    db.collection("products").where("storeId", "==", storeId).where(new FieldPath("promotion", "id"), "==", id).get(),
    chosen.size ? db.getAll(...[...chosen].map((productId) => db.collection("products").doc(productId))) : [],
  ]);
  const removed = before.docs.filter((product) => !chosen.has(product.id));
  const added = now.filter((product) => product.exists && product.get("storeId") === storeId);
  const promotion = sale ? productPromotion(id, sale) : null;
  const changes = [
    ...removed.map((product) => ({product, value: null})),
    ...added.map((product) => ({product, value: promotion})),
  ];
  await inGroups(changes, WRITES_AT_ONCE, (group) => {
    const batch = db.batch();
    group.forEach(({product, value}) => batch.update(product.ref, {promotion: value, updatedAt: FieldValue.serverTimestamp()}));
    return batch.commit();
  });
  await inGroups(changes, PROFILES_AT_ONCE, (group) =>
    Promise.all(group.map(({product}) => synchronizeProductPublicProfile(product.id))));
  await refreshProductCategorySummaries(changes.map(({product}) => product.data())).catch((error) => {
    console.error("Unable to refresh the store's product summary:", error);
  });
}

/* One message a week for each store. True when this one may go out. */
async function mayTellCustomers(storeId: string): Promise<boolean> {
  const reference = db.collection("storeSaleNews").doc(storeId);
  return db.runTransaction(async (transaction) => {
    const sentAt = (await transaction.get(reference)).get("sentAt");
    if (sentAt instanceof Timestamp && Date.now() - sentAt.toMillis() < STORE_SALE_LIMITS.newsEveryDays * DAY_MS) return false;
    transaction.set(reference, {sentAt: FieldValue.serverTimestamp()});
    return true;
  });
}

async function tellCustomers(id: string, sale: Data): Promise<{news: string; newsSentTo: number}> {
  const storeId = words(sale.storeId);
  const customers = await resolveStoreAudience(storeId);
  if (!customers.length) return {news: "nobody", newsSentTo: 0};
  if (!await mayTellCustomers(storeId)) return {news: "skipped", newsSentTo: 0};
  await customerStoreEvents.newStoreSale({
    customers,
    saleId: id,
    storeId,
    title: `${words(sale.name)} at ${words(sale.storeName)}`,
    body: `${saleLabel(sale)} on ${sale.productIds && (sale.productIds as string[]).length === 1 ? "1 product" : `${(sale.productIds as string[]).length} products`}.`,
  });
  return {news: "sent", newsSentTo: customers.length};
}

/* Run every minute: tells customers about a sale that started, and tidies up one that ended. */
export async function runDueStoreSales(): Promise<void> {
  const due = await db.collection("storeSales").where("dueAt", "<=", Timestamp.now()).orderBy("dueAt").limit(10).get();
  for (const document of due.docs) {
    /* Taken first, so a second timer or a retry never sends it again. */
    const taken = await db.runTransaction(async (transaction) => {
      const sale = (await transaction.get(document.ref)).data();
      const dueAt = sale?.dueAt;
      if (!sale || !(dueAt instanceof Timestamp) || dueAt.toMillis() > Date.now()) return null;
      const over = isOver(sale);
      const tell = !over && sale.news === "waiting";
      const change: Data = over
        ? {cleaned: true, ...(sale.news === "waiting" ? {news: "skipped"} : {})}
        : tell ? {news: "skipped"} : {};
      transaction.update(document.ref, {...change, dueAt: nextDue({...sale, ...change})});
      return {sale, over, tell};
    });
    if (!taken) continue;
    try {
      if (taken.over) await putSaleOnProducts(document.id, words(taken.sale.storeId), null);
      if (taken.tell) await document.ref.update(await tellCustomers(document.id, taken.sale));
    } catch (error) {
      console.error("A store's sale was not finished.", {saleId: document.id, error});
      /* Prices follow the dates by themselves; cleaning up is tried again. */
      if (taken.over) await document.ref.update({cleaned: false, dueAt: Timestamp.fromMillis(Date.now() + 10 * 60_000)});
      /* Not again: some customers may have the message already. */
      else await document.ref.update({news: "off"});
    }
  }
}
