/*
|--------------------------------------------------------------------------
| Product Service
|--------------------------------------------------------------------------
|
| Retrieves public product catalog models and private store inventory.
|
| Customer reads use productPublicProfiles. Store inventory reads use
| authenticated callable Functions rather than private Firestore documents.
|
*/

import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  type DocumentData,
  type Unsubscribe,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import { functions } from "@/lib/firebase";
import {httpsCallable} from "@/lib/serverFunctions";
import {loadStoreData} from "@/services/store/storeData";
import {
  loadCached,
  writeCached,
} from "@/services/cache/clientDataCache";
import type {
  Product,
} from "@/types/product";
import type {StoreCategory} from "../../../shared/store/storeCatalog";
import {isCustomerVisibleProduct, mapProductDocument} from "../../../shared/product/productMapper";

/** Firestore does not accept undefined values, including inside nested data. */
function removeUndefinedFields(
  data: Record<string, unknown>
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(data).flatMap(
      ([key, value]) => {
        if (value === undefined) {
          return [];
        }

        if (
          value !== null &&
          typeof value === "object" &&
          !Array.isArray(value) &&
          !(value instanceof Date)
        ) {
          return [[
            key,
            removeUndefinedFields(
              value as Record<string, unknown>
            ),
          ]];
        }

        return [[key, value]];
      }
    )
  );
}

/*
|--------------------------------------------------------------------------
| Map Product Image Variants
|--------------------------------------------------------------------------
|
| Converts Firestore imageVariants into the shared Product domain model.
|
| Legacy products may not have this field.
|
*/

/*
|--------------------------------------------------------------------------
| Map Product Gallery Images
|--------------------------------------------------------------------------
|
| Converts Firestore gallery data into the shared Product domain model.
|
| Legacy products may not have an images array.
|
*/

/* Sizes and tax types are LIA's own lists, which rarely change; the server checks them when a product is saved. */
const PRODUCT_CHOICES_MS = 10 * 60_000;

/**
 * Product service used throughout the application.
 */
export const productService = {
  /* Each category with a few products, and what is on sale. */
  async getStorePreview(storeId: string, forceRefresh = false): Promise<{categories: StoreCategory[]; onSale: Product[]}> {
    if (!storeId.trim()) return {categories: [], onSale: []};

    const cacheKey = `customer-store-product-preview:${storeId}`;
    const loadPreview = async () => {
        const result = await httpsCallable<
          {storeId: string},
          {
            categories: Array<{
              id: string;
              name: string;
              iconUrl: string;
              freshnessEligible: boolean;
              productCount: number;
              products: Array<{id: string} & DocumentData>;
            }>;
            onSale?: Array<{id: string} & DocumentData>;
          }
        >(functions, "getCustomerStoreProductPreview")({storeId});
        const visible = (products: Array<{id: string} & DocumentData>) => products
          .map((product) => mapProductDocument(product.id, product))
          .filter(isCustomerVisibleProduct);

        return {onSale: visible(result.data.onSale ?? []), categories: result.data.categories.map((category) => ({
          id: category.id,
          name: category.name,
          iconUrl: category.iconUrl,
          freshnessEligible: category.freshnessEligible,
          productCount: category.productCount,
          products: visible(category.products),
        })).filter((category) => category.productCount > 0)};
    };

    if (forceRefresh) {
      const preview = await loadPreview();
      return writeCached(cacheKey, preview, {ttlMs: 30_000, scope: "public"});
    }

    return loadCached(
      cacheKey,
      loadPreview,
      {ttlMs: 30_000, scope: "public"},
    );
  },

  async getStoreProductsPage(
    storeId: string,
    options: {
      cursor?: {name: string; id: string} | null;
      pageSize?: number;
      categoryValues?: string[];
      searchTerm?: string;
      onSale?: boolean;
    } = {},
  ): Promise<{
    products: Product[];
    hasMore: boolean;
    nextCursor: {name: string; id: string} | null;
  }> {
    if (!storeId.trim()) {
      return {products: [], hasMore: false, nextCursor: null};
    }

    const result = await httpsCallable<
      {
        storeId: string;
        cursor: {name: string; id: string} | null;
        pageSize: number;
        categoryValues?: string[];
        searchTerm?: string;
        onSale?: boolean;
      },
      {
        products: Array<{id: string} & DocumentData>;
        hasMore: boolean;
        nextCursor: {name: string; id: string} | null;
      }
    >(functions, "getCustomerStoreProducts")({
      storeId,
      cursor: options.cursor ?? null,
      pageSize: options.pageSize ?? 60,
      ...(options.categoryValues?.length
        ? {categoryValues: options.categoryValues}
        : {}),
      ...(options.searchTerm?.trim()
        ? {searchTerm: options.searchTerm.trim()}
        : {}),
      ...(options.onSale ? {onSale: true} : {}),
    });

    return {
      products: result.data.products.map((product) =>
        mapProductDocument(product.id, product)
      ),
      hasMore: result.data.hasMore === true,
      nextCursor: result.data.nextCursor,
    };
  },

  async getStoreProductSizeUnits(): Promise<Array<{value: string; label: string}>> {
    return loadCached("store-size-units", async () => {
      const result = await httpsCallable<unknown, {units: Array<{id: string; label: string}>}>(
        functions,
        "getStoreProductSizeUnits",
      )();
      return result.data.units.map((unit) => ({value: unit.id, label: unit.label}));
    }, {ttlMs: PRODUCT_CHOICES_MS});
  },

  async getStoreProductTaxConfiguration(): Promise<{
    classifications: Array<{
      id: string;
      name: string;
      description: string;
      requiresStoreConfirmation: boolean;
    }>;
    categories: Array<{
      categoryId: string;
      defaultTaxCategoryId: string | null;
      allowedTaxCategoryIds: string[];
    }>;
  }> {
    return loadCached("store-tax-configuration", async () => {
      const result = await httpsCallable<unknown, {
        classifications: Array<{
          id: string;
          name: string;
          description: string;
          requiresStoreConfirmation: boolean;
        }>;
        categories: Array<{
          categoryId: string;
          defaultTaxCategoryId: string | null;
          allowedTaxCategoryIds: string[];
        }>;
      }>(functions, "getStoreProductTaxConfiguration")();
      return result.data;
    }, {ttlMs: PRODUCT_CHOICES_MS});
  },

  /**
   * Get one product by its Firestore document ID.
   */
  async getProduct(
    productId: string
  ): Promise<Product | null> {
    if (!productId.trim()) {
      throw new Error(
        "A product ID is required."
      );
    }

    return loadCached(
      `customer-product:${productId}`,
      async () => {
        const snapshot = await getDoc(
          doc(db, "productPublicProfiles", productId)
        );

        if (!snapshot.exists()) return null;

        return mapProductDocument(
          snapshot.id,
          snapshot.data()
        );
      },
      { ttlMs: 30_000, scope: "public" },
    );
  },

  /**
   * Get every product belonging to one store.
   */
  async getStoreProducts(
    storeId: string,
    forceRefresh = false,
  ): Promise<Product[]> {
    if (!storeId.trim()) {
      return [];
    }

    const loadProducts = async () => {
      const products: Product[] = [];
      let cursor: {name: string; id: string} | null = null;
      do {
        const page = await productService.getStoreProductsPage(storeId, {
          cursor,
          pageSize: 100,
        });
        products.push(...page.products);
        cursor = page.hasMore ? page.nextCursor : null;
      } while (cursor);
      return products;
    };

    if (forceRefresh) {
      return loadProducts();
    }

    return loadCached(
      `customer-store-products:${storeId}`,
      loadProducts,
      { ttlMs: 20_000, scope: "public" },
    );
  },

  /**
   * Subscribe to a store's products. This is used by product listings so a
   * completed background image conversion updates the UI without a refresh.
   */
  listenToStoreProducts(
    storeId: string,
    onProducts: (products: Product[]) => void,
    onError?: (error: Error) => void
  ): Unsubscribe {
    if (!storeId.trim()) {
      onProducts([]);
      return () => undefined;
    }

    return onSnapshot(
      query(
        collection(db, "productPublicProfiles"),
        where("storeId", "==", storeId),
      ),
      (snapshot) => {
        onProducts(
          snapshot.docs.map((productDocument) =>
            mapProductDocument(productDocument.id, productDocument.data()),
          ),
        );
      },
      (error) => onError?.(error),
    );
  },

  /*
  |--------------------------------------------------------------------------
  | Private Store Inventory
  |--------------------------------------------------------------------------
  */

  async getOwnedStoreProducts(options: {
    mode?: "overview" | "page";
    category?: string;
    status?: "all" | "active" | "inactive" | "out_of_stock" | "low_stock" | "image_issues";
    search?: string;
    pageSize?: number;
    cursor?: string;
    sort?: "name" | "stock_asc" | "stock_desc" | "price_asc" | "price_desc" | "updated_desc";
  } = {}): Promise<{
    storeId: string;
    products: Product[];
    categories: Array<{
      id: string;
      name: string;
      count: number;
      products: Product[];
    }>;
    stats: {
      totalProducts: number;
      activeProducts: number;
      featuredProducts: number;
      totalStock: number;
        totalValue: number;
        outOfStockProducts: number;
        imageIssueProducts: number;
      };
    filteredCount: number;
    filteredStats: {active: number; outOfStock: number; imageIssues: number};
    nextCursor: string | null;
  }> {
    const result = await httpsCallable<
      typeof options,
      {
        storeId: string;
        products: Array<Record<string, unknown> & { id: string }>;
        categories: Array<{
          id: string;
          name: string;
          count: number;
          products: Array<Record<string, unknown> & {id: string}>;
        }>;
        stats: {
          totalProducts: number;
          activeProducts: number;
          featuredProducts: number;
          totalStock: number;
          totalValue: number;
          outOfStockProducts: number;
          imageIssueProducts: number;
        };
        filteredCount: number;
        filteredStats: {active: number; outOfStock: number; imageIssues: number};
        nextCursor: string | null;
      }
    >(
      functions,
      "getOwnedStoreProducts"
    )(options);

    return {
      storeId: result.data.storeId,
      products: result.data.products.map(
        (product) =>
          mapProductDocument(
            product.id,
            product as DocumentData
          )
      ),
      categories: result.data.categories.map((category) => ({
        ...category,
        products: category.products.map((product) => mapProductDocument(
          product.id,
          product as DocumentData,
        )),
      })),
      stats: result.data.stats,
      filteredCount: result.data.filteredCount,
      filteredStats: result.data.filteredStats,
      nextCursor: result.data.nextCursor,
    };
  },

  async getOwnedStoreProduct(
    productId: string
  ): Promise<Product | null> {
    if (!productId.trim()) {
      throw new Error(
        "A product ID is required."
      );
    }

    return loadStoreData(`product:${productId}`, async () => {
      const result = await httpsCallable<
        { productId: string },
        {
          product: Record<string, unknown> & { id: string };
        }
      >(
        functions,
        "getOwnedStoreProduct"
      )({ productId });

      return mapProductDocument(
        result.data.product.id,
        result.data.product as DocumentData
      );
    });
  },

  async getStoreInventoryAudit(pageSize = 10, cursor?: string): Promise<Array<{id: string; productName: string; action: string; createdAt: string; previous?: Record<string, unknown>; next?: Record<string, unknown>}>> {
    const result = await httpsCallable<{pageSize: number; cursor?: string}, {entries: Array<{id: string; productName: string; action: string; createdAt: string; previous?: Record<string, unknown>; next?: Record<string, unknown>}>}>(functions, "getStoreInventoryAudit")({pageSize, ...(cursor ? {cursor} : {})});
    return result.data.entries;
  },

  /*
  |--------------------------------------------------------------------------
  | Create Product
  |--------------------------------------------------------------------------
  */

  async createProduct(
    product: Omit<
      Product,
      "id" |
      "createdAt" |
      "updatedAt"
    >
  ): Promise<string> {
    const result = await httpsCallable<unknown, { productId: string }>(functions, "mutateStoreProduct")({ action: "create", product });
    return result.data.productId;
  },

  /*
|--------------------------------------------------------------------------
| Update Product Availability
|--------------------------------------------------------------------------
*/

async updateAvailability(
  productId: string,
  isAvailable: boolean
): Promise<void> {
  if (!productId.trim()) {
    throw new Error(
      "A product ID is required."
    );
  }

  await httpsCallable(functions, "mutateStoreProduct")({ action: "update", productId, product: { isAvailable } });
},

/*
|--------------------------------------------------------------------------
| Update Featured Status
|--------------------------------------------------------------------------
*/

async updateFeatured(
  productId: string,
  featured: boolean
): Promise<void> {
  if (!productId.trim()) {
    throw new Error(
      "A product ID is required."
    );
  }

  await httpsCallable(functions, "mutateStoreProduct")({ action: "update", productId, product: { featured } });
},

/*
|--------------------------------------------------------------------------
| Update Product
|--------------------------------------------------------------------------
*/

async updateProduct(
  productId: string,
  updates: Partial<
    Omit<
      Product,
      "id" |
      "storeId" |
      "createdAt" |
      "updatedAt"
    >
  >,
  expectedStock?: number,
): Promise<void> {
  if (!productId.trim()) {
    throw new Error(
      "A product ID is required."
    );
  }

  await httpsCallable(functions, "mutateStoreProduct")({ action: "update", productId, product: removeUndefinedFields(updates), ...(expectedStock !== undefined ? {expectedStock} : {}) });
},

/*
|--------------------------------------------------------------------------
| Delete Product
|--------------------------------------------------------------------------
*/

async deleteProduct(
  productId: string
): Promise<void> {
  if (!productId.trim()) {
    throw new Error(
      "A product ID is required."
    );
  }

  await httpsCallable(functions, "mutateStoreProduct")({ action: "delete", productId });
},

async discardFailedCreation(productId: string): Promise<void> {
  await httpsCallable(functions, "mutateStoreProduct")({action: "discard_failed_creation", productId});
},

/*
|--------------------------------------------------------------------------
| Duplicate Product
|--------------------------------------------------------------------------
*/

async duplicateProduct(
  product: Product
): Promise<string> {
  const result = await httpsCallable<unknown, { productId: string }>(functions, "mutateStoreProduct")({ action: "duplicate", productId: product.id });
  return result.data.productId;
},

async bulkUpdateAvailability(productIds: string[], isAvailable: boolean): Promise<void> {
  await httpsCallable(functions, "mutateStoreProduct")({action: "bulk_update", productIds, isAvailable});
},

async importInventory(rows: Array<{productId: string; stock?: number; price?: number}>): Promise<void> {
  await httpsCallable(functions, "mutateStoreProduct")({action: "bulk_inventory", rows});
},

  /**
   * Get available products belonging to one store.
   *
   * Filtering happens after retrieval so this method does not require
   * an additional Firestore composite index.
   */
  async getAvailableStoreProducts(
    storeId: string
  ): Promise<Product[]> {
    const products =
      await this.getStoreProducts(storeId);

    return products.filter(
      (product) =>
        product.isAvailable &&
        product.stock > 0
    );
  },

  /**
   * Get all products.
   *
   * This will be useful for the future admin panel, search,
   * reporting, and inventory tools.
   */
  async getProducts(): Promise<Product[]> {
    const snapshot = await getDocs(
      collection(db, "productPublicProfiles")
    );

    return snapshot.docs.map(
      (productDocument) =>
        mapProductDocument(
          productDocument.id,
          productDocument.data()
        )
    );
  },
};
