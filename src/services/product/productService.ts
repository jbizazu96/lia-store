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
import { httpsCallable } from "firebase/functions";
import {
  loadCached,
  writeCached,
} from "@/services/cache/clientDataCache";
import type {
  Product,
  ProductGalleryImage,
  ProductImageVariants,
} from "@/types/product";
import type {Category} from "@/types/category";
import { mapItemMenuOptions, mapItemOptionSettings, mapMenuOptionGroups } from "@/types/optionGroup";

function isCustomerVisibleProduct(product: Product): boolean {
  return product.isAvailable && (
    product.imageStatus === undefined ||
    product.imageStatus === "none" ||
    product.imageStatus === "ready"
  );
}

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

function mapImageVariants(
  imageVariants: unknown
): ProductImageVariants | undefined {
  if (
    !imageVariants ||
    typeof imageVariants !==
      "object"
  ) {
    return undefined;
  }

  return imageVariants as ProductImageVariants;
}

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

function mapProductGalleryImages(
  images: unknown
): ProductGalleryImage[] | undefined {
  if (!Array.isArray(images)) {
    return undefined;
  }

  return images
    .map(
      (
        image
      ): ProductGalleryImage | null => {
        if (
          !image ||
          typeof image !==
            "object"
        ) {
          return null;
        }

        const data =
          image as Record<
            string,
            unknown
          >;

        if (
          typeof data.id !==
            "string" ||
          !data.id.trim()
        ) {
          return null;
        }

        return {
          id:
            data.id,

          altText:
            typeof data.altText ===
              "string"
              ? data.altText
              : "",

          position:
            typeof data.position ===
              "number"
              ? data.position
              : 0,

          isPrimary:
            data.isPrimary ===
              true,

          status:
            typeof data.status ===
              "string"
              ? data.status as
                  ProductGalleryImage[
                    "status"
                  ]
              : "none",

          imageUrl:
            typeof data.imageUrl ===
              "string"
              ? data.imageUrl
              : "",

          imageVariants:
            mapImageVariants(
              data.imageVariants
            ),

          originalImagePath:
            typeof data.originalImagePath ===
              "string"
              ? data.originalImagePath
              : null,

          optimizedImagePath:
            typeof data.optimizedImagePath ===
              "string"
              ? data.optimizedImagePath
              : null,

          imageError:
            typeof data.imageError ===
              "string"
              ? data.imageError
              : null,

          createdAt:
            data.createdAt &&
            typeof data.createdAt ===
              "object" &&
            "toDate" in data.createdAt
              ? (
                  data.createdAt as {
                    toDate: () => Date;
                  }
                )
                  .toDate()
                  .toISOString()
              : typeof data.createdAt ===
                  "string"
              ? data.createdAt
              : undefined,

          updatedAt:
            data.updatedAt &&
            typeof data.updatedAt ===
              "object" &&
            "toDate" in data.updatedAt
              ? (
                  data.updatedAt as {
                    toDate: () => Date;
                  }
                )
                  .toDate()
                  .toISOString()
              : typeof data.updatedAt ===
                  "string"
              ? data.updatedAt
              : undefined,
        };
      }
    )
    .filter(
      (
        image
      ): image is ProductGalleryImage =>
        image !== null
    )
    .sort(
      (
        firstImage,
        secondImage
      ) =>
        firstImage.position -
        secondImage.position
    );
}

/**
 * Convert raw Firestore data into the shared Product domain model.
 *
 * All product queries use this mapper so every page receives
 * products with the same structure and fallback values.
 */
function mapProductDocument(
  productId: string,
  data: DocumentData
): Product {
  return {
  /**
   * Firestore document ID.
   */
  id: productId,

  /**
   * Store that owns this product.
   */
  storeId: data.storeId ?? "",

  /**
   * Product information.
   */
  name: data.name ?? "Unnamed Product",

  description: data.description ?? "",

  category: data.category ?? "Uncategorized",

  taxCategoryId: typeof data.taxCategoryId === "string" ? data.taxCategoryId : null,

  taxClassificationSource:
    data.taxClassificationSource === "category_default" ||
    data.taxClassificationSource === "store_confirmed"
      ? data.taxClassificationSource
      : null,

  /**
   * Manufacturer or brand.
   *
   * Example:
   * • Coca-Cola
   * • Nestlé
   * • Maggi
   */
  brand: data.brand ?? undefined,

  /**
   * Selling price.
   */
  price: data.price ?? 0,

  /**
   * Number of units currently available.
   */
  stock: data.stock ?? 0,

  lowStockThreshold: data.lowStockThreshold ?? 10,

  /**
   * Product image saleed to customers.
   */
  imageUrl: data.imageUrl ?? "",

  imageVariants:
  mapImageVariants(
    data.imageVariants
  ),
  
  images:
  mapProductGalleryImages(
    data.images
  ),

primaryImageId:
  typeof data.primaryImageId ===
    "string"
    ? data.primaryImageId
    : null,
    
  /**
   * Image pipeline fields are updated by the background image function.
   * Keeping them in the shared mapper lets real-time listeners react when
   * the optimized image is ready.
   */
  imageStatus: data.imageStatus ?? undefined,

  originalImagePath: data.originalImagePath ?? undefined,

  optimizedImagePath: data.optimizedImagePath ?? undefined,

  imageError: data.imageError ?? undefined,

  /**
   * Internal inventory SKU.
   */
  sku: data.sku ?? "",

  /**
   * Whether customers can purchase this product.
   */
  isAvailable: data.isAvailable ?? true,

  /**
   * Featured products appear first throughout the app.
   */
  featured: data.featured ?? false,

  /**
   * Product package size.
   *
   * Examples:
   * • 5 lb
   * • 500 ml
   * • 12 oz
   */
  size: data.size ?? null,

  /**
   * Average customer rating.
   */
  rating: data.rating ?? undefined,

  /**
   * Number of customer reviews.
   */
  reviewCount: data.reviewCount ?? 0,

  /**
   * Number of units sold.
   *
   * Used for:
   * • Best Sellers
   * • Trending Products
   * • Analytics
   */
  soldCount: data.soldCount ?? 0,

  /**
   * Active promotion attached to this product.
   *
   * Null means no promotion.
   */
  promotion: data.promotion ?? null,

  /**
   * Restaurant items: the store kind, option groups, and note setting
   * published on the customer copy.
   */
  storeKind: data.storeKind === "restaurant" ? "restaurant" : data.storeKind === "grocery" ? "grocery" : undefined,

  optionGroups: mapMenuOptionGroups(data.optionGroups),

  /* Missing means allowed, matching how the server saves menu items. */
  allowSpecialInstructions: data.allowSpecialInstructions !== false,

  /*
   * Owner screens: the saved group IDs, in order. The edit form starts
   * from these, so dropping them would clear an item's options on save.
   */
  optionGroupIds: Array.isArray(data.optionGroupIds)
    ? data.optionGroupIds.filter((id: unknown): id is string => typeof id === "string")
    : [],

  optionGroupSettings: mapItemOptionSettings(data.optionGroupSettings),

  /* The item's own options; undefined for items saved before they existed. */
  menuOptions: mapItemMenuOptions(data.menuOptions),

  /**
   * Creation timestamp.
   *
   * Firestore stores a Timestamp.
   * Our Product domain stores an ISO string.
   */
  createdAt:
    data.createdAt?.toDate?.()?.toISOString?.() ??
    data.createdAt ??
    "",

  /**
   * Last update timestamp.
   */
  updatedAt:
    data.updatedAt?.toDate?.()?.toISOString?.() ??
    data.updatedAt ??
    "",
};
}

/**
 * Product service used throughout the application.
 */
export const productService = {
  async getStoreProductPreview(storeId: string, forceRefresh = false): Promise<Category[]> {
    if (!storeId.trim()) return [];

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
          }
        >(functions, "getCustomerStoreProductPreview")({storeId});

        return result.data.categories.map((category) => ({
          id: category.id,
          name: category.name,
          iconUrl: category.iconUrl,
          freshnessEligible: category.freshnessEligible,
          productCount: category.productCount,
          products: category.products
            .map((product) => mapProductDocument(product.id, product))
            .filter(isCustomerVisibleProduct),
        })).filter((category) => category.productCount > 0);
    };

    if (forceRefresh) {
      const categories = await loadPreview();
      return writeCached(cacheKey, categories, {ttlMs: 30_000, scope: "public"});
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
    const result = await httpsCallable<unknown, {units: Array<{id: string; label: string}>}>(
      functions,
      "getStoreProductSizeUnits",
    )();
    return result.data.units.map((unit) => ({value: unit.id, label: unit.label}));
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
