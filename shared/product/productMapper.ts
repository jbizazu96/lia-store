/*
 * Turns a product as Firebase stores it into LIA's Product. The website and
 * the mobile app both use this, so they always read a product the same way.
 */
import type {Product, ProductGalleryImage, ProductImageVariants} from "../types/product";
import {mapItemMenuOptions, mapItemOptionSettings, mapMenuOptionGroups} from "../types/optionGroup";

/* The shape Firebase gives documents: field types are not known. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ProductDocument = Record<string, any>;

export function isCustomerVisibleProduct(product: Product): boolean {
  return product.isAvailable && (
    product.imageStatus === undefined ||
    product.imageStatus === "none" ||
    product.imageStatus === "ready"
  );
}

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
export function mapProductDocument(
  productId: string,
  data: ProductDocument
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

  hasChoices: data.hasChoices === true || (Array.isArray(data.optionGroups) && data.optionGroups.length > 0),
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
