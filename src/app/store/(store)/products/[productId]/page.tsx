"use client";

/*
|--------------------------------------------------------------------------
| Edit Product Page
|--------------------------------------------------------------------------
|
| Loads one product through productService and saves changes using the
| shared ProductFormData model.
|
| Direct Firestore access does not belong in this page.
|
*/

import {
  productGalleryService,
} from "@/services/product/productGalleryService";

import type {
  ProductGalleryImageSelection,
} from "@/types/productForm";

import {
  use,
  useEffect,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import Link from "next/link";
import {useStoreWording} from "@/hooks/useStoreWording";

import {
  Archive,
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

import {ProductFormSkeleton} from "@/components/store/products/ProductFormSkeleton";

import {
  ProductForm,
} from "@/components/store/products/ProductForm";

import type {
  Product,
} from "@/types/product";

import type {
  ProductFormSubmission,
} from "@/types/productFormSubmission";

import {
  productGalleryImageService,
} from "@/services/product/productGalleryImageService";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useConfirmation} from "@/context/ConfirmationContext";

/*
|--------------------------------------------------------------------------
| Props
|--------------------------------------------------------------------------
*/

interface EditProductPageProps {
  params: Promise<{
    productId: string;
  }>;
}

/*
|--------------------------------------------------------------------------
| Page
|--------------------------------------------------------------------------
*/

export default function EditProductPage({
  params,
}: EditProductPageProps) {
  const {showSuccess} = useSuccessToast();
  const {confirm} = useConfirmation();
  const wording = useStoreWording();
  const {
    productId,
  } = use(params);

  const router =
    useRouter();

  const [
    product,
    setProduct,
  ] = useState<Product | null>(
    null
  );

  const [
    galleryImages,
    setGalleryImages,
  ] = useState<
    ProductGalleryImageSelection[]
  >([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  const [
    deleting,
    setDeleting,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState<string | null>(
    null
  );

  /*
  |--------------------------------------------------------------------------
  | Load Product
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    let isMounted = true;

    const unsubscribe =
      onAuthStateChanged(
        auth,
        async (user) => {
          if (!user) {
            router.replace("/login");
            return;
          }

          try {
            setLoading(true);
            setError(null);

            const entry =
              await storeWorkspaceClientService
                .getEntry();

            const storeId =
              entry.store?.id ?? null;

            if (!storeId) {
              router.replace(
                "/store/onboarding/owner"
              );

              return;
            }

            const loadedProduct =
              await productService.getOwnedStoreProduct(
                productId
              );

            const loadedGalleryImages =
              await productGalleryService.getAllProductImages(
                productId
              );

            if (!loadedProduct) {
              if (isMounted) {
                setProduct(null);

                setError(
                  `${wording.Item} not found.`
                );
              }

              return;
            }

            /*
             * A store owner may only edit products belonging to their store.
             */

            if (
              loadedProduct.storeId !==
              storeId
            ) {
              if (isMounted) {
                setProduct(null);

                setError(
                  `You do not have permission to edit this ${wording.item}.`
                );
              }

              return;
            }

            if (isMounted) {
              setProduct(
                loadedProduct
              );

              setGalleryImages(
                loadedGalleryImages.map(
                  (image) => ({
                    role:
                      image.isPrimary
                        ? "front"
                        : "back",

                    existingImageId:
                      image.id,

                    file: null,

                    previewUrl:
                      image.imageUrl,

                    markedForRemoval:
                      false,
                  })
                )
              );
            }
          } catch (loadError) {
            console.error(
              "Error loading product:",
              loadError
            );

            if (isMounted) {
              setProduct(null);

              setError(
                `Failed to load ${wording.item}.`
              );
            }
          } finally {
            if (isMounted) {
              setLoading(false);
            }
          }
        }
      );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [
    productId,
    router,
    wording,
  ]);

  /*
  |--------------------------------------------------------------------------
  | Save Product
  |--------------------------------------------------------------------------
  */

  /*
|--------------------------------------------------------------------------
| Save Product
|--------------------------------------------------------------------------
*/

const handleSubmit =
async ({
  data,
  imageFiles,
}: ProductFormSubmission) => {
  if (!product) {
    return;
  }

  /*
  |--------------------------------------------------------------------------
  | Resolve Front Image State
  |--------------------------------------------------------------------------
  */

  const frontImage =
    imageFiles.find(
      (image) =>
        image.isPrimary
    );

  const frontWillRemain =
    Boolean(
      frontImage &&
      (
        frontImage.file ||
        frontImage.id
      )
    );

  if (!frontWillRemain) {
    setError(
      wording.frontImageRequired
    );

    return;
  }

  try {
    setSubmitting(
      true
    );

    setError(
      null
    );

    /*
    |--------------------------------------------------------------------------
    | Update Product Data
    |--------------------------------------------------------------------------
    |
    | Image fields are not written here.
    |
    | The gallery upload Function will update the parent product when the new
    | front image finishes processing.
    |
    */

    await productService.updateProduct(
      product.id,
      {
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

        sku:
          data.sku,

        isAvailable:
          data.isAvailable,

        featured:
          data.featured,

        size:
          data.size,

        promotion:
          data.promotion,
        /* Older items not yet converted keep pointing at their groups. */
        ...(data.menuOptions
          ? {menuOptions: data.menuOptions}
          : {optionGroupIds: data.optionGroupIds, optionGroupSettings: data.optionGroupSettings}),
        allowSpecialInstructions: data.allowSpecialInstructions,
      },
      product.stock,
    );

    /*
    |--------------------------------------------------------------------------
    | Load Current Form Image State
    |--------------------------------------------------------------------------
    */

    const frontSelection =
      imageFiles.find(
        (image) =>
          image.isPrimary
      );

    const backSelection =
      imageFiles.find(
        (image) =>
          !image.isPrimary
      );

    const selectedImages = [
      frontSelection
        ? {
            ...frontSelection,

            role:
              "front" as const,

            position:
              0,
          }
        : null,

      backSelection
        ? {
            ...backSelection,

            role:
              "back" as const,

            position:
              1,
          }
        : null,
    ].filter(
      (
        image
      ): image is NonNullable<
        typeof image
      > =>
        image !== null
    );

    /*
    |--------------------------------------------------------------------------
    | Delete Removed Existing Images
    |--------------------------------------------------------------------------
    |
    | A gallery submission whose file is null represents an unchanged image.
    |
    | Removed images are not present in imageFiles, so compare the original
    | loaded gallery state with the submitted state.
    |
    */

        const removedExistingImages =
          imageFiles.filter(
            (image) =>
              image.existingImageId &&
              (
                image.markedForRemoval ||
                image.file instanceof File
              )
          );

    /*
    |--------------------------------------------------------------------------
    | Upload New Or Replacement Images
    |--------------------------------------------------------------------------
    |
    | Each newly selected file receives a new gallery-image document ID.
    |
    | Existing unchanged images are skipped.
    |
    */

    const uploadTasks =
      selectedImages
        .filter(
          (
            image
          ): image is
            typeof image & {
              file: File;
            } =>
            image.file instanceof
              File
        )
        .map(
          (image) =>
            productGalleryImageService
              .uploadGalleryImage({
                productId:
                  product.id,

                storeId:
                  product.storeId,

                imageId:
                  image.id,

                role:
                  image.role,

                file:
                  image.file,

                altText:
                  image.altText,

                position:
                  image.position,
              })
        );

    /*
    |--------------------------------------------------------------------------
    | Execute Image Changes
    |--------------------------------------------------------------------------
    |
    | New uploads happen first.
    |
    | This prevents a front-image replacement from temporarily leaving the
    | product with no valid front image.
    |
    */

    await Promise.all(
      uploadTasks
    );

    const deleteTasks =
  removedExistingImages.map(
    (image) =>
      productGalleryImageService
        .deleteGalleryImage({
          productId:
            product.id,

          galleryImageId:
            image.existingImageId!,
        })
  );

    await Promise.all(
      deleteTasks
    );

    showSuccess(
      `${wording.Item} updated successfully.`
    );

    router.push(
      "/store/products"
    );
  } catch (submitError) {
    console.error(
      "Error updating product:",
      submitError
    );

    setError(
      submitError instanceof Error
        ? submitError.message
        : `Failed to update ${wording.item}. Please try again.`
    );
  } finally {
    setSubmitting(
      false
    );
  }
};

  /*
  |--------------------------------------------------------------------------
  | Delete Product
  |--------------------------------------------------------------------------
  */

  const handleDelete =
    async () => {
      if (!product) {
        return;
      }

      const confirmed = await confirm({
        title: `Archive ${wording.item}?`,
        message: wording.archiveMessage,
        confirmLabel: `Archive ${wording.item}`,
        cancelLabel: `Keep ${wording.item}`,
        destructive: true,
      });

      if (!confirmed) {
        return;
      }

      try {
        setDeleting(true);
        setError(null);

        await productService.deleteProduct(
          product.id
        );

        showSuccess(`${wording.Item} archived.`);

        router.push(
          "/store/products"
        );
      } catch (deleteError) {
        console.error(
          "Error deleting product:",
          deleteError
        );

        setError(
          `Failed to archive ${wording.item}. Please try again.`
        );
      } finally {
        setDeleting(false);
      }
    };

  if (loading) return <ProductFormSkeleton />;

  if (!product) {
    return (
      <div className="mx-auto max-w-6xl rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
        <p className="text-slate-600">{error ?? `${wording.Item} not found.`}</p>
        <Link href="/store/products" className="mt-5 inline-block rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white outline-none hover:bg-orange-700 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2">
          Back to {wording.catalog.toLowerCase()}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header>
        <Link href="/store/products" className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 outline-none transition-colors hover:text-orange-700 focus-visible:ring-2 focus-visible:ring-orange-500">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All {wording.items}
        </Link>
        <div className="mt-3 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Edit {wording.item}</h1>
            <p className="mt-1 break-words text-sm text-slate-500">{product.name}</p>
          </div>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting || submitting}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-red-700 outline-none transition-colors hover:border-red-200 hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Archive aria-hidden="true" className="h-4 w-4" /> {deleting ? "Archiving…" : "Archive"}
          </button>
        </div>
      </header>

      <ProductForm
        initialData={product}
        initialImages={galleryImages}
        onSubmit={handleSubmit}
        loading={submitting || deleting}
        submitLabel="Save changes"
        submitError={error}
      />
    </div>
  );
}
