"use client";

/*
|--------------------------------------------------------------------------
| Product Form
|--------------------------------------------------------------------------
|
| Shared form used by:
|
| - Add Product
| - Edit Product
|
| Responsibilities:
|
| - Collect product details
| - Manage front and back image selection
| - Validate form values
| - Normalize data before submission
|
| This component contains no Firestore or Storage logic.
|
*/

import {
  useEffect,
  useState,
} from "react";

import type {
  FormEvent,
} from "react";

import Link from "next/link";
import {useStoreWording} from "@/hooks/useStoreWording";
import {RESTAURANT_AVAILABLE_STOCK, categoryStoreKinds, restaurantStock} from "@/config/storeKinds";
import {MenuItemOptionsField} from "@/components/store/products/options/MenuItemOptionsField";

import {
  DollarSign,
  Package,
  Ruler,
  Save,
  Star,
} from "lucide-react";

import {
  ProductImageGalleryField,
} from "@/components/store/products/ProductImageGalleryField";

import {
  ProductPromotionSection,
} from "@/components/store/products/ProductPromotionSection";

import {useProductCategories} from "@/hooks/useProductCategories";

import {
  PRODUCT_SIZE_UNITS,
} from "@/config/productFormOptions";
import {productService} from "@/services/product/productService";

import {
  useConfirmation,
} from "@/context/ConfirmationContext";

import {
  useUnsavedChanges,
} from "@/hooks/useUnsavedChanges";

import type {
  ProductFormData,
  ProductGalleryImageSelection,
} from "@/types/productForm";

import type {
  ProductFormSubmission,
} from "@/types/productFormSubmission";

/*
|--------------------------------------------------------------------------
| Props
|--------------------------------------------------------------------------
*/

interface ProductFormProps {
  initialData?:
    | Partial<ProductFormData>
    | null;

  initialImages?:
    ProductGalleryImageSelection[];

  onSubmit: (
    submission: ProductFormSubmission
  ) => void | Promise<void>;

  loading: boolean;

  submitLabel: string;

  successMessage?: string | null;
}

const EMPTY_INITIAL_IMAGES: ProductGalleryImageSelection[] = [];

function titleCaseBrand(value: string): string {
  return value.replace(
    /(^|[\s\-'’])([A-Za-zÀ-ÖØ-öø-ÿ])/g,
    (_match, separator: string, letter: string) => `${separator}${letter.toUpperCase()}`,
  );
}

/*
|--------------------------------------------------------------------------
| Empty Form
|--------------------------------------------------------------------------
*/

const EMPTY_FORM_DATA:
ProductFormData = {
  name: "",

  description: "",

  category: "",

  taxCategoryId: null,

  brand: "",

  price: 0,

  stock: 0,

  lowStockThreshold: 10,

  sku: "",

  /*
   * Legacy primary image URL.
   *
   * Existing products may still use this field.
   */
  imageUrl: "",

  isAvailable: true,

  featured: false,

  size: null,

  promotion: null,

  optionGroupIds: [],

  optionGroupSettings: {},

  allowSpecialInstructions: true,
};

/*
|--------------------------------------------------------------------------
| Component
|--------------------------------------------------------------------------
*/

export function ProductForm({
  initialData,
  initialImages = EMPTY_INITIAL_IMAGES,
  onSubmit,
  loading,
  submitLabel,
  successMessage,
}: ProductFormProps) {
  const wording = useStoreWording();
  const categories = useProductCategories();
  const {
    confirm,
  } = useConfirmation();

  const [
    hasUnsavedChanges,
    setHasUnsavedChanges,
  ] = useState(false);

  useUnsavedChanges(
    hasUnsavedChanges
  );

  /*
  |--------------------------------------------------------------------------
  | Product Form State
  |--------------------------------------------------------------------------
  */

  const [
    formData,
    setFormData,
  ] = useState<ProductFormData>(
    /* New restaurant items start as available to order. */
    () => wording.countsStock
      ? EMPTY_FORM_DATA
      : {...EMPTY_FORM_DATA, stock: RESTAURANT_AVAILABLE_STOCK}
  );

  /*
   * String states allow numeric inputs to become temporarily empty while the
   * store owner is typing.
   */

  const [
    priceInput,
    setPriceInput,
  ] = useState("");

  const [
    stockInput,
    setStockInput,
  ] = useState("");

  const [
    sizeValueInput,
    setSizeValueInput,
  ] = useState("");

  const [
    sizeUnit,
    setSizeUnit,
  ] = useState("each");

  const [sizeUnits, setSizeUnits] = useState<Array<{value: string; label: string}>>(
    PRODUCT_SIZE_UNITS.map((unit) => ({...unit})),
  );
  const [taxConfiguration, setTaxConfiguration] = useState<{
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
  }>({classifications: [], categories: []});
  const [taxConfigurationLoading, setTaxConfigurationLoading] = useState(true);
  const [taxConfigurationError, setTaxConfigurationError] = useState("");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    let active = true;
    void productService.getStoreProductSizeUnits().then((units) => {
      if (!active) return;
      setSizeUnits(() => {
        const existingUnit = initialData?.size?.unit;
        return existingUnit && !units.some((unit) => unit.value === existingUnit)
          ? [{value: existingUnit, label: `${existingUnit} (existing ${wording.item})`}, ...units]
          : units;
      });
      if (!initialData?.size?.unit && units.length === 0) setSizeUnit("");
    }).catch(() => undefined);
    return () => { active = false; };
  }, [initialData?.size?.unit, wording.item]);

  useEffect(() => {
    let active = true;
    void productService.getStoreProductTaxConfiguration()
      .then((configuration) => {
        if (active) setTaxConfiguration(configuration);
      })
      .catch(() => {
        if (active) setTaxConfigurationError(
          `Tax classifications could not be loaded. Retry before making this ${wording.item} available.`
        );
      })
      .finally(() => {
        if (active) setTaxConfigurationLoading(false);
      });
    return () => { active = false; };
  }, [wording.item]);

  const selectedCategoryTaxConfiguration = taxConfiguration.categories.find(
    (category) => category.categoryId === formData.category,
  );
  const allowedTaxClassifications = (
    selectedCategoryTaxConfiguration?.allowedTaxCategoryIds ?? []
  ).flatMap((id) => {
    const classification = taxConfiguration.classifications.find((item) => item.id === id);
    return classification ? [classification] : [];
  });
  const defaultTaxClassification = taxConfiguration.classifications.find(
    (classification) =>
      classification.id === selectedCategoryTaxConfiguration?.defaultTaxCategoryId,
  );
  const needsTaxConfirmation =
    allowedTaxClassifications.length > 1 ||
    defaultTaxClassification?.requiresStoreConfirmation === true;
  const selectedTaxCategoryId =
    formData.taxCategoryId &&
    allowedTaxClassifications.some((classification) =>
      classification.id === formData.taxCategoryId
    )
      ? formData.taxCategoryId
      : !needsTaxConfirmation
        ? defaultTaxClassification?.id ?? null
        : null;

  /*
  |--------------------------------------------------------------------------
  | New Gallery Images
  |--------------------------------------------------------------------------
  |
  | Front image:
  | - Required for new products
  | - Always primary
  |
  | Back image:
  | - Optional
  | - Used on the product-details page
  |
  */

  const [
    imageFiles,
    setImageFiles,
  ] = useState<
    ProductGalleryImageSelection[]
  >([]);

  /*
  |--------------------------------------------------------------------------
  | Load Initial Product Data
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!initialData) {
      return;
    }

    const price =
      initialData.price ?? 0;

    const stock =
      initialData.stock ?? 0;

    const size =
      initialData.size ?? null;

    queueMicrotask(() => {
      setFormData({
        ...EMPTY_FORM_DATA,
        ...initialData,
        brand: titleCaseBrand(initialData.brand ?? ""),
        price,
        stock,
        size,
        promotion: initialData.promotion ?? null,
      });
      setPriceInput(price > 0 ? price.toString() : "");
      setStockInput(stock > 0 ? stock.toString() : "");
      setSizeValueInput(size && size.value > 0 ? size.value.toString() : "");
      setSizeUnit(size?.unit ?? "each");
      setImageFiles(initialImages);
    });

    /*
    |--------------------------------------------------------------------------
    | Load Existing Gallery Images
    |--------------------------------------------------------------------------
    |
    | Used by the Edit Product page.
    |
    */

  }, [initialData, initialImages]);

  /*
  |--------------------------------------------------------------------------
  | Generic Field Update
  |--------------------------------------------------------------------------
  */

  const updateField = <
    Key extends keyof ProductFormData
  >(
    field: Key,
    value: ProductFormData[Key]
  ) => {
    setHasUnsavedChanges(
      true
    );

    setFormData(
      (current) => ({
        ...current,

        [field]:
          value,
      })
    );
  };

  /*
  |--------------------------------------------------------------------------
  | Gallery Update
  |--------------------------------------------------------------------------
  */

  const handleGalleryChange = (
    nextImages:
      ProductGalleryImageSelection[]
  ) => {
    setImageFiles(
      nextImages
    );

    setHasUnsavedChanges(
      true
    );
  };

  /*
  |--------------------------------------------------------------------------
  | Pricing
  |--------------------------------------------------------------------------
  */

  const handlePriceChange = (
    value: string
  ) => {
    setPriceInput(
      value
    );

    const parsedPrice =
      Number.parseFloat(
        value
      );

    updateField(
      "price",
      Number.isFinite(
        parsedPrice
      )
        ? parsedPrice
        : 0
    );
  };

  /*
  |--------------------------------------------------------------------------
  | Stock
  |--------------------------------------------------------------------------
  */

  const handleStockChange = (
    value: string
  ) => {
    setStockInput(
      value
    );

    const parsedStock =
      Number.parseInt(
        value,
        10
      );

    updateField(
      "stock",
      Number.isFinite(
        parsedStock
      )
        ? parsedStock
        : 0
    );
  };

  /*
  |--------------------------------------------------------------------------
  | Size
  |--------------------------------------------------------------------------
  */

  const handleSizeValueChange = (
    value: string
  ) => {
    setSizeValueInput(
      value
    );

    const parsedValue =
      Number.parseFloat(
        value
      );

    if (
      !Number.isFinite(
        parsedValue
      ) ||
      parsedValue <= 0
    ) {
      updateField(
        "size",
        null
      );

      return;
    }

    updateField(
      "size",
      {
        value:
          parsedValue,

        unit:
          sizeUnit,
      }
    );
  };

  const handleSizeUnitChange = (
    value: string
  ) => {
    setSizeUnit(
      value
    );

    const parsedValue =
      Number.parseFloat(
        sizeValueInput
      );

    if (
      Number.isFinite(
        parsedValue
      ) &&
      parsedValue > 0
    ) {
      updateField(
        "size",
        {
          value:
            parsedValue,

          unit:
            value,
        }
      );
    }
  };

  /*
  |--------------------------------------------------------------------------
  | Submit
  |--------------------------------------------------------------------------
  */

  const handleSubmit = async (
    event:
      FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setValidationError("");

    /*
    |--------------------------------------------------------------------------
    | Product Validation
    |--------------------------------------------------------------------------
    */

    if (
      !formData.name.trim()
    ) {
      setValidationError(
        `${wording.Item} name is required.`
      );

      return;
    }

    if (
      !formData.category
    ) {
      setValidationError(
        "Please select a category."
      );

      return;
    }

    if (formData.isAvailable && !selectedTaxCategoryId) {
      setValidationError(
        allowedTaxClassifications.length > 0
          ? `Confirm the ${wording.item} tax classification before making it available.`
          : `LIA Admin must map this ${wording.item} category to a tax classification before the ${wording.item} can be made available.`
      );
      return;
    }

    if (
      formData.price <= 0
    ) {
      setValidationError(
        "Regular price must be greater than zero."
      );

      return;
    }

    if (
      formData.stock < 0
    ) {
      setValidationError(
        `${wording.stockQuantity} cannot be negative.`
      );

      return;
    }

    const frontImage =
      imageFiles.find(
        (image) =>
          image.role ===
          "front"
      );

    /*
     * New products require a front image.
     *
     * Existing products may keep their current image when no new front image
     * is selected.
     */

    if (
      !initialData &&
      !frontImage
    ) {
      setValidationError(
        wording.uploadFrontImage
      );

      return;
    }

    /*
    |--------------------------------------------------------------------------
    | Edit Confirmation
    |--------------------------------------------------------------------------
    */

    if (initialData) {
      const confirmed =
        await confirm({
          title:
            `Save ${wording.item} changes?`,

          message:
            `Your ${wording.item} updates will be visible after saving.`,

          confirmLabel:
            "Save changes",

          cancelLabel:
            "Keep editing",
        });

      if (!confirmed) {
        return;
      }
    }

    /*
    |--------------------------------------------------------------------------
    | Normalize Product Data
    |--------------------------------------------------------------------------
    */

    const normalizedData:
    ProductFormData = {
      ...formData,

      taxCategoryId:
        selectedTaxCategoryId,

      name:
        formData.name.trim(),

      description:
        formData.description.trim(),

      brand:
        titleCaseBrand(formData.brand.trim()),

      sku:
        formData.sku.trim(),

      size:
        formData.size &&
        formData.size.value > 0
          ? formData.size
          : null,

      promotion:
        formData.promotion,
    };

    /*
    |--------------------------------------------------------------------------
    | Normalize Gallery Submission
    |--------------------------------------------------------------------------
    |
    | Front:
    | - Position 0
    | - Primary
    |
    | Back:
    | - Position 1
    | - Secondary
    |
    */

    const gallerySubmission =
  imageFiles
    .map(
      (image) => {
        const position: 0 | 1 =
          image.role === "front"
            ? 0
            : 1;

        return {
         
          /*
          * Unchanged existing images keep their document ID.
          *
          * Replacement files receive a new document ID so the old image and its
          * Storage variants remain available until the replacement upload succeeds.
          */
          id:
            image.file
              ? crypto.randomUUID()
              : image.existingImageId ??
                crypto.randomUUID(),
          

          existingImageId:
            image.existingImageId,

          file:
            image.file,

          altText:
            image.role === "front"
              ? wording.frontImageAlt
              : wording.backImageAlt,

          position,

          isPrimary:
            image.role === "front",

          markedForRemoval:
            image.markedForRemoval === true,
        };
      }
    )
        .sort(
          (
            firstImage,
            secondImage
          ) =>
            firstImage.position -
            secondImage.position
        );

    /*
     * Clear the navigation warning immediately before submission.
     */

    setHasUnsavedChanges(
      false
    );

    await onSubmit({
      data:
        normalizedData,

      imageFiles:
        gallerySubmission,
    });
  };

  /*
  |--------------------------------------------------------------------------
  | Form
  |--------------------------------------------------------------------------
  */

  return (
    <form
      onSubmit={
        handleSubmit
      }
      noValidate
      className="space-y-6"
    >
      {validationError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{validationError}</div>}
      <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start">
      {/*
      |--------------------------------------------------------------------------
      | Product Images
      |--------------------------------------------------------------------------
      */}

      <aside className="lg:sticky lg:top-6">
        <ProductImageGalleryField
          images={
            imageFiles
          }
          onChange={
            handleGalleryChange
          }
          disabled={
            loading
          }
        />
      </aside>

      <div className="space-y-6">

      {/*
      |--------------------------------------------------------------------------
      | Product Fields
      |--------------------------------------------------------------------------
      */}

      <div className="space-y-5 rounded-2xl border border-gray-100 bg-white p-5">
        {/* Name and Category */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {wording.ItemTitle} Name *
            </label>

            <input
              type="text"
              value={
                formData.name
              }
              onChange={(
                event
              ) =>
                updateField(
                  "name",
                  event.target.value
                )
              }
              disabled={
                loading
              }
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 focus:border-transparent focus:ring-2 focus:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-60"
              placeholder={wording.namePlaceholder}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Category *
            </label>

            <select
              value={
                formData.category
              }
              onChange={(event) => {
                const nextCategory = event.target.value;
                const mapping = taxConfiguration.categories.find(
                  (category) => category.categoryId === nextCategory,
                );
                const allowed = mapping?.allowedTaxCategoryIds ?? [];
                const defaultClassification = taxConfiguration.classifications.find(
                  (classification) => classification.id === mapping?.defaultTaxCategoryId,
                );
                const requiresConfirmation =
                  allowed.length > 1 ||
                  defaultClassification?.requiresStoreConfirmation === true;
                setHasUnsavedChanges(true);
                setFormData((current) => ({
                  ...current,
                  category: nextCategory,
                  taxCategoryId:
                    !requiresConfirmation && defaultClassification
                      ? defaultClassification.id
                      : null,
                }));
              }}
              disabled={
                loading
              }
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 focus:ring-2 focus:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-60"
              required
            >
              <option value="">
                Select category
              </option>

              {categories.filter(
                (category) =>
                  categoryStoreKinds(category.storeKinds).includes(wording.kind) ||
                  category.id === initialData?.category
              ).map(
                (category) => (
                  <option
                    key={
                      category.id
                    }
                    value={
                      category.id
                    }
                  >
                    {category.name}
                  </option>
                )
              )}
            </select>
          </div>
        </div>

        {formData.category && (
          <div className="rounded-xl border border-orange-100 bg-orange-50/50 p-4">
            <p className="text-sm font-bold text-slate-800">Tax classification *</p>
            {taxConfigurationLoading ? (
              <p className="mt-2 text-sm text-slate-500">Loading LIA tax options…</p>
            ) : taxConfigurationError ? (
              <p className="mt-2 text-sm font-medium text-red-700">{taxConfigurationError}</p>
            ) : allowedTaxClassifications.length === 0 ? (
              <div className="mt-2 text-sm leading-6 text-amber-800">
                <p>LIA Admin has not mapped this category to a tax classification.</p>
                <p className="font-semibold">You may save it only when {wording.listedLabel} is turned off.</p>
              </div>
            ) : needsTaxConfirmation ? (
              <div className="mt-3 space-y-2">
                <p className="text-sm leading-6 text-slate-600">Choose the option that best describes this {wording.item}. This is used to calculate sales tax and is not a browsing category.</p>
                {allowedTaxClassifications.map((classification) => (
                  <label key={classification.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border bg-white p-3 ${selectedTaxCategoryId === classification.id ? "border-orange-400 ring-1 ring-orange-200" : "border-slate-200"}`}>
                    <input
                      type="radio"
                      name="taxCategoryId"
                      checked={selectedTaxCategoryId === classification.id}
                      onChange={() => updateField("taxCategoryId", classification.id)}
                      disabled={loading}
                      className="mt-1 h-4 w-4 accent-orange-600"
                    />
                    <span>
                      <b className="block text-sm text-slate-800">{classification.name}</b>
                      <span className="mt-1 block text-xs leading-5 text-slate-500">{classification.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <div className="mt-2 rounded-xl bg-white p-3">
                <p className="text-sm font-bold text-slate-800">{defaultTaxClassification?.name}</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">{defaultTaxClassification?.description}</p>
                <p className="mt-2 text-xs font-semibold text-emerald-700">Automatically assigned by LIA Admin.</p>
              </div>
            )}
          </div>
        )}

        {/* Brand and SKU (grocery only) */}
        {(wording.showsBrand || wording.showsSku) && <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {wording.showsBrand && <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Brand
            </label>

            <input
              type="text"
              value={
                formData.brand
              }
              onChange={(
                event
              ) =>
                updateField(
                  "brand",
                  event.target.value
                )
              }
              onBlur={() => updateField("brand", titleCaseBrand(formData.brand.trim()))}
              disabled={
                loading
              }
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 focus:ring-2 focus:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-60"
              placeholder="e.g., Maggi"
            />
          </div>}

          {wording.showsSku && <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              SKU
            </label>

            <input
              type="text"
              value={
                formData.sku
              }
              onChange={(
                event
              ) =>
                updateField(
                  "sku",
                  event.target.value
                )
              }
              disabled={
                loading
              }
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 uppercase focus:ring-2 focus:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-60"
              placeholder={wording.skuPlaceholder}
            />
          </div>}
        </div>}

        {/* Description */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Description
          </label>

          <textarea
            value={
              formData.description
            }
            onChange={(
              event
            ) =>
              updateField(
                "description",
                event.target.value
              )
            }
            disabled={
              loading
            }
            rows={3}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 focus:border-transparent focus:ring-2 focus:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-60"
            placeholder={wording.descriptionPlaceholder}
          />
        </div>

        {/* Price */}
        <div className="max-w-md">
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Regular Price ($) *
          </label>

          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

            <input
              type="number"
              step="0.01"
              min="0"
              value={
                priceInput
              }
              onChange={(
                event
              ) =>
                handlePriceChange(
                  event.target.value
                )
              }
              disabled={
                loading
              }
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 focus:ring-2 focus:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-60"
              placeholder="e.g., 14.99"
              required
            />
          </div>

          <p className="mt-1 text-xs text-gray-400">
            Add a discount promotion below to show a sale price.
          </p>
        </div>

        {/* Stock and Size */}
        <div className={`grid grid-cols-1 gap-4 ${wording.showsSize ? "md:grid-cols-3" : ""}`}>
          {!wording.countsStock ? (
          <fieldset>
            <legend className="mb-1 block text-sm font-medium text-gray-700">
              {wording.stockQuantity} *
            </legend>
            <div className="grid max-w-md grid-cols-2 gap-2">
              {([true, false] as const).map((answer) => (
                <label
                  key={answer ? "yes" : "no"}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${(formData.stock > 0) === answer ? (answer ? "border-green-500 bg-green-50 text-green-700" : "border-red-400 bg-red-50 text-red-700") : "border-gray-200 bg-gray-50 text-gray-600"}`}
                >
                  <input
                    type="radio"
                    name="availableToOrder"
                    className="sr-only"
                    checked={(formData.stock > 0) === answer}
                    onChange={() => updateField("stock", restaurantStock(answer))}
                    disabled={loading}
                  />
                  {answer ? "Yes" : "No, sold out"}
                </label>
              ))}
            </div>
            <p className="mt-1 text-xs text-gray-400">
              Customers can add this item to their cart only when you answer yes.
            </p>
          </fieldset>
          ) : (
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {wording.stockQuantity} *
            </label>

            <div className="relative">
              <Package className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

              <input
                type="number"
                min="0"
                step="1"
                value={
                  stockInput
                }
                onChange={(
                  event
                ) =>
                  handleStockChange(
                    event.target.value
                  )
                }
                disabled={
                  loading
                }
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 focus:ring-2 focus:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-60"
                placeholder="e.g., 50"
                required
              />
            </div>
          </div>
          )}

          {wording.showsSize && <>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {wording.sizeValue}
            </label>

            <div className="relative">
              <Ruler className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

              <input
                type="number"
                min="0"
                step="0.01"
                value={
                  sizeValueInput
                }
                onChange={(
                  event
                ) =>
                  handleSizeValueChange(
                    event.target.value
                  )
                }
                disabled={
                  loading
                }
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 focus:ring-2 focus:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-60"
                placeholder="e.g., 2"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {wording.sizeUnit}
            </label>

            <select
              value={
                sizeUnit
              }
              onChange={(
                event
              ) =>
                handleSizeUnitChange(
                  event.target.value
                )
              }
              disabled={
                loading
              }
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 focus:ring-2 focus:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {sizeUnits.map(
                (unit) => (
                  <option
                    key={
                      unit.value
                    }
                    value={
                      unit.value
                    }
                  >
                    {unit.label}
                  </option>
                )
              )}
            </select>
          </div>
          </>}
        </div>

        {/* Product Settings */}
        <div className="flex flex-col gap-4 border-t border-gray-200 pt-4 sm:flex-row sm:items-center sm:justify-end">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={
                formData.featured
              }
              onChange={(
                event
              ) =>
                updateField(
                  "featured",
                  event.target.checked
                )
              }
              disabled={
                loading
              }
              className="h-4 w-4 rounded text-orange-500 focus:ring-orange-500"
            />

            <Star className="h-4 w-4 text-yellow-500" />

            Featured
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={
                formData.isAvailable
              }
              onChange={(
                event
              ) =>
                updateField(
                  "isAvailable",
                  event.target.checked
                )
              }
              disabled={
                loading
              }
              className="h-4 w-4 rounded text-green-500 focus:ring-green-500"
            />

            {wording.listedLabel}
          </label>
        </div>

        {/* Promotion */}
        <ProductPromotionSection
          promotion={
            formData.promotion
          }
          onChange={(
            promotion
          ) =>
            updateField(
              "promotion",
              promotion
            )
          }
        />
      </div>

      {/* Restaurant options: proteins, sides, extras */}
      {wording.kind === "restaurant" && (
        <MenuItemOptionsField
          groupIds={formData.optionGroupIds}
          onGroupIdsChange={(ids) => updateField("optionGroupIds", ids)}
          settings={formData.optionGroupSettings}
          onSettingsChange={(settings) => updateField("optionGroupSettings", settings)}
          allowSpecialInstructions={formData.allowSpecialInstructions}
          onAllowSpecialInstructionsChange={(allowed) => updateField("allowSpecialInstructions", allowed)}
          disabled={loading}
        />
      )}

      {/* Success */}
      {successMessage && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 px-3 py-2"
        >
          <p className="text-sm font-medium text-green-700">
            {successMessage}
          </p>
        </div>
      )}

      {/* Submit */}
      <div className="flex gap-3 border-t border-gray-200 pt-4">
        <Link
          href="/store/products"
          className="flex-1 rounded-xl border border-gray-200 py-3 text-center font-medium text-gray-600 transition hover:bg-gray-50"
        >
          Cancel
        </Link>

        <button
          type="submit"
          disabled={
            loading
          }
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 py-3 font-semibold text-white transition hover:from-orange-600 hover:to-orange-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <>
              <Save className="h-4 w-4" />

              {submitLabel}
            </>
          )}
        </button>
      </div>
      </div>
      </div>
    </form>
  );
}
