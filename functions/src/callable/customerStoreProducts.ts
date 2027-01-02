/*
|--------------------------------------------------------------------------
| Customer Store Product Catalog Callable
|--------------------------------------------------------------------------
|
| Customer store pages use this callable instead of querying
| productPublicProfiles from the browser. The function returns only the
| customer-safe product projection and never reads private products/{id}
| inventory documents for the client.
|
*/

import {resolveStoreKind} from "../common/storeKinds";
import * as admin from "firebase-admin";
import {
  getFirestore,
} from "firebase-admin/firestore";
import {
  HttpsError,
  onCall,
} from "firebase-functions/v2/https";
import {isSaleOn} from "../payment/pricing/productSale";
import {normalizeCatalogSearchText} from "../services/catalog/catalogSearchTokens";

if (admin.apps.length === 0) {
  admin.initializeApp();
}

const db = getFirestore("default");
const DEFAULT_PRODUCT_PAGE_SIZE = 60;
const MAXIMUM_PRODUCT_PAGE_SIZE = 100;
const STORE_PREVIEW_PRODUCTS_PER_CATEGORY = 10;
const MAXIMUM_STORE_PREVIEW_CATEGORIES = 50;
const STORE_PREVIEW_SALE_PRODUCTS = 20;
const MAXIMUM_PROMOTED_PRODUCTS = 60;

function pageSize(value: unknown): number {
  const requested = typeof value === "number" ? Math.floor(value) : 0;
  return Math.min(
    MAXIMUM_PRODUCT_PAGE_SIZE,
    Math.max(1, requested || DEFAULT_PRODUCT_PAGE_SIZE)
  );
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function number(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : fallback;
}

function timestamp(value: unknown): string {
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    const date = value.toDate();

    return date instanceof Date ? date.toISOString() : "";
  }

  return typeof value === "string" ? value : "";
}

function publicProduct(
  productId: string,
  data: Record<string, unknown>,
  storeKind: unknown,
) {
  return {
    id: productId,
    storeId: text(data.storeId),
    name: text(data.name),
    description: text(data.description),
    category: text(data.category),
    brand: text(data.brand),
    price: number(data.price),
    stock: Math.max(0, Math.floor(number(data.stock))),
    imageUrl: text(data.imageUrl),
    imageVariants: data.imageVariants ?? null,
    primaryImageId: typeof data.primaryImageId === "string"
      ? data.primaryImageId
      : null,
    imageStatus: text(data.imageStatus) || "none",
    isAvailable: data.isAvailable !== false,
    featured: data.featured === true,
    size: data.size ?? null,
    rating: number(data.rating),
    reviewCount: Math.max(0, Math.floor(number(data.reviewCount))),
    soldCount: Math.max(0, Math.floor(number(data.soldCount))),
    promotion: data.promotion ?? null,
    /* Restaurant items open the item page so customers can pick options. */
    storeKind: resolveStoreKind(storeKind ?? data.storeKind),
    hasChoices: Array.isArray(data.optionGroups) && data.optionGroups.length > 0,
    createdAt: timestamp(data.createdAt),
    updatedAt: timestamp(data.updatedAt),
  };
}

/* A sale that hasn't started or is over is on its products too. */
const promotedProducts = (storeId: string) => db.collection("productPublicProfiles")
  .where("storeId", "==", storeId)
  .where("isAvailable", "==", true)
  .where(new admin.firestore.FieldPath("promotion", "type"), "in", ["discount", "bogo"]);

const isOnSaleNow = (product: admin.firestore.QueryDocumentSnapshot) =>
  number(product.get("stock")) > 0 && isSaleOn(product.get("promotion"));

/** A page of everything the store has on sale today. */
async function saleProducts(storeId: string, storeKind: unknown, after: string, size: number) {
  let last = after;
  for (;;) {
    const query = promotedProducts(storeId).orderBy(admin.firestore.FieldPath.documentId(), "asc");
    const found = await (last ? query.startAfter(last) : query).limit(size + 1).get();
    const page = found.docs.slice(0, size);
    const hasMore = found.docs.length > size;
    const products = page.filter(isOnSaleNow).map((product) => publicProduct(product.id, product.data(), storeKind));
    last = page.at(-1)?.id ?? "";
    /* Never an empty page while there are more. */
    if (products.length || !hasMore) {
      return {products, hasMore, nextCursor: hasMore ? {name: text(page.at(-1)?.get("name")), id: last} : null};
    }
  }
}

export const getCustomerStoreProducts = onCall(
  {
    region: "us-central1",
  },
  async (request) => {
    const storeId = typeof request.data?.storeId === "string"
      ? request.data.storeId.trim()
      : "";
    const categoryValues = Array.isArray(request.data?.categoryValues)
      ? Array.from(new Set(request.data.categoryValues
        .map((value: unknown) => text(value).trim())
        .filter(Boolean)))
        .slice(0, 10)
      : [];
    const searchTerm = normalizeCatalogSearchText(request.data?.searchTerm);
    const cursorName = text(request.data?.cursor?.name).trim();
    const cursorId = text(request.data?.cursor?.id).trim();
    const size = pageSize(request.data?.pageSize);

    if (!storeId || storeId.length > 200) {
      throw new HttpsError("invalid-argument", "The store ID is invalid.");
    }

    /*
     * A public profile is the visibility authority. A store that is inactive,
     * suspended, or awaiting approval has no profile and exposes no catalog.
     */
    const store = await db
      .collection("storePublicProfiles")
      .doc(storeId)
      .get();

    if (!store.exists) {
      throw new HttpsError("not-found", "This store is not available.");
    }

    if (request.data?.onSale === true) {
      return saleProducts(storeId, store.data()?.storeKind, cursorId, size);
    }

    let productQuery = db
      .collection("productPublicProfiles")
      .where("storeId", "==", storeId)
      .orderBy("name", "asc")
      .orderBy(admin.firestore.FieldPath.documentId(), "asc");

    if (categoryValues.length === 1) {
      productQuery = productQuery.where("category", "==", categoryValues[0]);
    } else if (categoryValues.length > 1) {
      productQuery = productQuery.where("category", "in", categoryValues);
    }
    if (searchTerm.length >= 2) {
      productQuery = productQuery
        .where("searchTokens", "array-contains", searchTerm)
        .where("isAvailable", "==", true);
    }

    if (cursorName && cursorId) {
      productQuery = productQuery.startAfter(cursorName, cursorId);
    }

    const products = await productQuery.limit(size + 1).get();
    const pageDocuments = products.docs.slice(0, size);
    const lastDocument = pageDocuments.at(-1);

    return {
      products: pageDocuments.map((product) =>
        publicProduct(product.id, product.data(), store.data()?.storeKind)
      ),
      hasMore: products.docs.length > size,
      nextCursor: lastDocument
        ? {name: text(lastDocument.data().name), id: lastDocument.id}
        : null,
    };
  }
);

/**
 * Returns a bounded store landing-page catalog. Counts use Firestore's
 * aggregation API, while only a small first row of products is transferred
 * for each admin-managed category. Full category catalogs remain paginated by
 * getCustomerStoreProducts.
 */
export const getCustomerStoreProductPreview = onCall(
  {region: "us-central1"},
  async (request) => {
    const storeId = typeof request.data?.storeId === "string"
      ? request.data.storeId.trim()
      : "";

    if (!storeId || storeId.length > 200) {
      throw new HttpsError("invalid-argument", "The store ID is invalid.");
    }

    const [store, categories] = await Promise.all([
      db.collection("storePublicProfiles").doc(storeId).get(),
      db.collection("categories")
        .orderBy("name", "asc")
        .limit(MAXIMUM_STORE_PREVIEW_CATEGORIES)
        .get(),
    ]);

    if (!store.exists) {
      throw new HttpsError("not-found", "This store is not available.");
    }

    const promoted = promotedProducts(storeId)
      .limit(MAXIMUM_PROMOTED_PRODUCTS)
      .get();

    const previews = await Promise.all(categories.docs.map(async (category) => {
      const products = db.collection("productPublicProfiles")
        .where("storeId", "==", storeId)
        .where("category", "==", category.id)
        .where("isAvailable", "==", true);
      const [count, sample] = await Promise.all([
        products.count().get(),
        products
          .orderBy("name", "asc")
          .orderBy(admin.firestore.FieldPath.documentId(), "asc")
          .limit(STORE_PREVIEW_PRODUCTS_PER_CATEGORY)
          .get(),
      ]);

      return {
        id: category.id,
        name: text(category.get("name")) || category.id,
        iconUrl: text(category.get("iconUrl")),
        freshnessEligible: category.get("freshnessEligible") === true,
        productCount: count.data().count,
        products: sample.docs.map((product) =>
          publicProduct(product.id, product.data(), store.data()?.storeKind)
        ),
      };
    }));

    return {
      categories: previews.filter((category) => category.productCount > 0),
      onSale: (await promoted).docs
        .filter(isOnSaleNow)
        .slice(0, STORE_PREVIEW_SALE_PRODUCTS)
        .map((product) => publicProduct(product.id, product.data(), store.data()?.storeKind)),
      previewLimit: STORE_PREVIEW_PRODUCTS_PER_CATEGORY,
    };
  },
);
