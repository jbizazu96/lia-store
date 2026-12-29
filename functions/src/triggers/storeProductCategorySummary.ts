import * as admin from "firebase-admin";
import {FieldValue, getFirestore} from "firebase-admin/firestore";
import type {Written} from "../common/documentTasks";

if (admin.apps.length === 0) admin.initializeApp();
const db = getFirestore("default");

function text(value: unknown): string { return typeof value === "string" ? value.trim() : ""; }

async function refreshCategory(storeId: string, categoryId: string): Promise<void> {
  if (!storeId || !categoryId) return;
  const reference = db.collection("stores").doc(storeId).collection("productCategorySummaries").doc(categoryId);
  const products = db.collection("products").where("storeId", "==", storeId).where("isArchived", "==", false).where("category", "==", categoryId);
  const [count, preview, category] = await Promise.all([
    products.count().get(),
    products.orderBy("nameSearch").limit(10).get(),
    db.collection("categories").doc(categoryId).get(),
  ]);
  if (count.data().count === 0) { await reference.delete().catch(() => undefined); return; }
  await reference.set({
    categoryId,
    name: text(category.data()?.name) || categoryId,
    count: count.data().count,
    products: preview.docs.map((item) => ({id: item.id, ...item.data()})),
    updatedAt: FieldValue.serverTimestamp(),
  });
}

/**
 * Updates the summaries of every store category these products are or were in.
 * The store's products page reads them, so product changes made by a store
 * call this before answering; otherwise the page shows the old product.
 */
export async function refreshProductCategorySummaries(products: Array<Record<string, unknown> | undefined>): Promise<void> {
  const pairs = new Map<string, {storeId: string; categoryId: string}>();
  products.forEach((data) => {
    const storeId = text(data?.storeId); const categoryId = text(data?.category);
    if (storeId && categoryId) pairs.set(`${storeId}:${categoryId}`, {storeId, categoryId});
  });
  await Promise.all([...pairs.values()].map(({storeId, categoryId}) => refreshCategory(storeId, categoryId)));
}

export async function storeProductCategorySummarySync(event: Written<"productId">): Promise<void> {
  await refreshProductCategorySummaries([event.data?.before.data(), event.data?.after.data()]);
}
