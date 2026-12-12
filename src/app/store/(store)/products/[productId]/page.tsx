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
  ArrowLeft,
  Trash2,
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
  BrandedLoader,
} from "@/components/ui/BrandedLoader";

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

        showSuccess(`${wording.Item} deleted successfully.`);

        router.push(
          "/store/products"
        );
      } catch (deleteError) {
        console.error(
          "Error deleting product:",
          deleteError
        );

        setError(
          `Failed to delete ${wording.item}. Please try again.`
        );
      } finally {
        setDeleting(false);
      }
    };

  /*
  |--------------------------------------------------------------------------
  | Loading
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return (
      <BrandedLoader
        message={`Loading ${wording.ItemTitle} Details`}
      />
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Error / Missing Product
  |--------------------------------------------------------------------------
  */

  if (!product) {
    return (
      <div className="py-12 text-center">
        <p className="text-gray-500">
          {error ??
            `${wording.Item} not found.`}
        </p>

        <Link
          href="/store/products"
          className="mt-4 inline-block text-orange-600 hover:text-orange-700"
        >
          Back to {wording.catalog}
        </Link>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Page
  |--------------------------------------------------------------------------
  */

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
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
              Edit {wording.ItemTitle}
            </h1>

            <p className="text-sm text-gray-500">
              {product.name}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDelete}
          disabled={
            deleting ||
            submitting
          }
          className="flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={`Delete ${wording.item}`}
        >
          <Trash2 className="h-4 w-4" />

          {deleting
            ? "Deleting..."
            : "Delete"}
        </button>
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
          initialData={product}
          initialImages={
            galleryImages
          }
          onSubmit={handleSubmit}
          loading={
            submitting ||
            deleting
          }
          submitLabel="Save Changes"
        />
      </div>
    </div>
  );
}
