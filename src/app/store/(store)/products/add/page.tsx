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
  useRef,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import Link from "next/link";
import {useStoreWording} from "@/hooks/useStoreWording";

import {
  ArrowLeft,
  CheckCircle2,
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

import {ProductFormSkeleton} from "@/components/store/products/ProductFormSkeleton";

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

  /* The form resets below the fold, so bring the confirmation into view. */
  const successRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (success) successRef.current?.scrollIntoView({block: "center"});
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
      `“${data.name}” was added. Its photo can take a minute to appear.`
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

  if (loadingStore) return <ProductFormSkeleton />;

  if (!storeId) {
    return error
      ? <p role="alert" className="mx-auto max-w-6xl rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>
      : null;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header>
        <Link href="/store/products" className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 outline-none transition-colors hover:text-orange-700 focus-visible:ring-2 focus-visible:ring-orange-500">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All {wording.items}
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">Add a {wording.item}</h1>
        <p className="mt-1 text-sm text-slate-500">Start with a photo, a name and a price. You can change anything later.</p>
      </header>

      {success && (
        <div ref={successRef} role="status" className="flex flex-col gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-950 sm:flex-row sm:items-center">
          <p className="flex min-w-0 flex-1 items-start gap-2 font-medium">
            <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" /> {success} Add another below.
          </p>
          <Link href="/store/products" className="shrink-0 rounded-lg font-semibold text-orange-700 outline-none hover:text-orange-800 focus-visible:ring-2 focus-visible:ring-orange-500">View {wording.items}</Link>
        </div>
      )}

      <ProductForm
        key={formKey}
        onSubmit={handleSubmit}
        loading={submitting}
        submitLabel={`Add ${wording.item}`}
        submitError={error}
      />
    </div>
  );
}
