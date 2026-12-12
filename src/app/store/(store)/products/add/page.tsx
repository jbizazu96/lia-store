"use client";

/*
|--------------------------------------------------------------------------
| Add Product Page
|--------------------------------------------------------------------------
|
| Resolves the signed-in store and creates products through productService.
|
| This page contains no direct Firestore access.
|
*/

import type {
  ProductFormSubmission,
} from "@/types/productFormSubmission";

import {
  useEffect,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import Link from "next/link";
import {useStoreWording} from "@/hooks/useStoreWording";

import {
  ArrowLeft,
} from "lucide-react";

import {
  onAuthStateChanged,
} from "firebase/auth";

import {
  auth,
} from "@/lib/firebase";

import {
  productService,
} from "@/services/product/productService";

import {
  storeWorkspaceClientService,
} from "@/services/store/storeWorkspaceClientService";

import {
  ProductForm,
} from "@/components/store/products/ProductForm";

import {
  BrandedLoader,
} from "@/components/ui/BrandedLoader";

import {useSuccessToast} from "@/context/SuccessToastContext";

import {
  productGalleryImageService,
} from "@/services/product/productGalleryImageService";

/*
|--------------------------------------------------------------------------
| Page
|--------------------------------------------------------------------------
*/

export default function AddProductPage() {
  const {showSuccess} = useSuccessToast();
  const wording = useStoreWording();
  const router =
    useRouter();

  const [
    storeId,
    setStoreId,
  ] = useState<string | null>(
    null
  );

  const [
    loadingStore,
    setLoadingStore,
  ] = useState(true);

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState<string | null>(
    null
  );

  const [
    formKey,
    setFormKey,
  ] = useState(0);

  const [
    success,
    setSuccess,
  ] = useState<string | null>(null);

  /*
  |--------------------------------------------------------------------------
  | Resolve Store
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    const unsubscribe =
      onAuthStateChanged(
        auth,
        async (user) => {
          if (!user) {
            router.replace("/login");
            return;
          }

          try {
            setLoadingStore(true);
            setError(null);

            const entry =
              await storeWorkspaceClientService
                .getEntry();

            const resolvedStoreId =
              entry.store?.id ?? null;

            if (!resolvedStoreId) {
              router.replace(
                "/store/onboarding/owner"
              );

              return;
            }

            setStoreId(
              resolvedStoreId
            );
          } catch (loadError) {
            console.error(
              "Error resolving store:",
              loadError
            );

            setError(
              `Failed to load your ${wording.business}.`
            );
          } finally {
            setLoadingStore(false);
          }
        }
      );

    return unsubscribe;
  }, [router, wording]);

  useEffect(() => {
    if (!success) {
      return;
    }

    const timeoutId = window.setTimeout(
      () => setSuccess(null),
      5000
    );

    return () => window.clearTimeout(timeoutId);
  }, [success]);

 /*
|--------------------------------------------------------------------------
| Create Product
|--------------------------------------------------------------------------
*/

const handleSubmit =
async ({
  data,
  imageFiles,
}: ProductFormSubmission) => {
  if (!storeId) {
    setError(
      `${wording.Business} not found.`
    );

    return;
  }

  const frontImage =
    imageFiles.find(
      (image) =>
        image.isPrimary
    );

  const backImage =
    imageFiles.find(
      (image) =>
        !image.isPrimary
    );

  const backImageFile =
    backImage?.file;

  if (!frontImage?.file) {
    setError(
      wording.frontImageRequired
    );

    return;
  }

  if (backImage && !backImageFile) {
    setError(
      wording.backImageInvalid
    );

    return;
  }

  let createdProductId:
    | string
    | null = null;

  try {
    setSubmitting(
      true
    );

    setError(
      null
    );

    setSuccess(
      null
    );


    /*
    |--------------------------------------------------------------------------
    | Create Parent Product
    |--------------------------------------------------------------------------
    |
    | The parent product keeps the primary front-image fields used by:
    |
    | - Store cards
    | - Search
    | - Cart
    | - Checkout
    | - Orders
    |
    | The background Function fills those fields after the front image is
    | processed.
    |
    */

    const productId =
      await productService.createProduct(
        {
          storeId,

          name:
            data.name,

          description:
            data.description,

          category:
            data.category,

          taxCategoryId:
            data.taxCategoryId,

          brand:
            data.brand,

          price:
            data.price,

          stock:
            data.stock,

          lowStockThreshold: data.lowStockThreshold,

          imageUrl:
            "",

          imageVariants:
            undefined,

          images:
            undefined,

          primaryImageId:
            frontImage.id,

          sku:
            data.sku,

          isAvailable:
            data.isAvailable,

          featured:
            data.featured,

          size:
            data.size,

          reviewCount:
            0,

          soldCount:
            0,

          promotion:
            data.promotion,
          ...(data.menuOptions
            ? {menuOptions: data.menuOptions}
            : {optionGroupIds: data.optionGroupIds, optionGroupSettings: data.optionGroupSettings}),
          allowSpecialInstructions: data.allowSpecialInstructions,

          imageStatus:
            "uploading",

          originalImagePath:
            undefined,

          optimizedImagePath:
            undefined,

          imageError:
            null,
        }
      );

    createdProductId =
      productId;

    /*
    |--------------------------------------------------------------------------
    | Upload Front And Back Images
    |--------------------------------------------------------------------------
    |
    | Both original files upload concurrently.
    |
    | Front:
    | - Required
    | - Primary
    | - Mirrored onto the parent product when processing finishes
    |
    | Back:
    | - Optional
    | - Stored only in the gallery subcollection
    |
    */

    const uploadTasks = [
      productGalleryImageService
        .uploadGalleryImage({
          productId,

          storeId,

          imageId:
            frontImage.id,

          role:
            "front",

          file:
            frontImage.file,

          altText:
            frontImage.altText,

          position:
            0,
        }),
    ];

    if (backImage && backImageFile) {
      uploadTasks.push(
        productGalleryImageService
          .uploadGalleryImage({
            productId,

            storeId,

            imageId:
              backImage.id,

            role:
              "back",

            file:
            backImageFile,

            altText:
              backImage.altText,

            position:
              1,
          })
      );
    }

    await Promise.all(
      uploadTasks
    );

    /*
    |--------------------------------------------------------------------------
    | Reset Form
    |--------------------------------------------------------------------------
    */

    setFormKey(
      (currentKey) =>
        currentKey + 1
    );

    setSuccess(
      `${wording.Item} added. Image processing will continue in the background.`
    );

    showSuccess(
      `${wording.Item} added successfully.`
    );
  } catch (submitError) {
    /*
     * A product without its required front image must not remain in inventory.
     * The protected delete callable also removes gallery metadata, while the
     * product-deletion trigger clears any Storage object that may have won a
     * concurrent upload race.
     */
    if (createdProductId) {
      try {
        await productService.discardFailedCreation(
          createdProductId
        );
      } catch (rollbackError) {
        console.error(
          "Unable to roll back the product after its image upload failed:",
          rollbackError
        );
      }
    }

    console.error(
      "Error adding product:",
      submitError
    );

    setError(
      submitError instanceof Error
        ? submitError.message
        : `Failed to add ${wording.item}. Please try again.`
    );
  } finally {
    setSubmitting(
      false
    );
  }
};

  /*
  |--------------------------------------------------------------------------
  | Loading
  |--------------------------------------------------------------------------
  */

  if (loadingStore) {
    return (
      <BrandedLoader
        message={`Loading ${wording.Business}`}
      />
    );
  }

  if (!storeId) {
    return null;
  }

  /*
  |--------------------------------------------------------------------------
  | Page
  |--------------------------------------------------------------------------
  */

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/store/products"
          className="rounded-xl p-2 transition hover:bg-gray-100"
          aria-label={`Back to ${wording.catalog.toLowerCase()}`}
        >
          <ArrowLeft className="h-5 w-5 text-gray-500" />
        </Link>

        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Add {wording.ItemTitle}
          </h1>

          <p className="text-sm text-gray-500">
            Add a new {wording.item} to your{" "}
            {wording.business}
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3">
          <p className="text-sm text-red-600">
            {error}
          </p>
        </div>
      )}

      {/* Form */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <ProductForm
          key={formKey}
          onSubmit={handleSubmit}
          loading={submitting}
          submitLabel={`Add ${wording.ItemTitle}`}
          successMessage={success}
        />
      </div>
    </div>
  );
}
