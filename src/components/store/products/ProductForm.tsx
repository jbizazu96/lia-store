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

import {useEffect, useState, type FormEvent} from "react";
import Link from "next/link";
import {AlertCircle, Loader2} from "lucide-react";
import {MenuItemOptionsField} from "@/components/store/products/options/MenuItemOptionsField";
import {FormCard, FormField, SwitchField, focusRing, inputClass} from "@/components/store/StoreFormFields";
import {ProductImageGalleryField} from "@/components/store/products/ProductImageGalleryField";
import {ProductPreviewCard} from "@/components/store/products/ProductPreviewCard";
import {ProductPromotionSection} from "@/components/store/products/ProductPromotionSection";
import {ProductTaxField} from "@/components/store/products/ProductTaxField";
import {PRODUCT_SIZE_UNITS} from "@/config/productFormOptions";
import {RESTAURANT_AVAILABLE_STOCK, categoryStoreKinds, restaurantStock} from "@/config/storeKinds";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useProductCategories} from "@/hooks/useProductCategories";
import {useStoreWording} from "@/hooks/useStoreWording";
import {useUnsavedChanges} from "@/hooks/useUnsavedChanges";
import {productService} from "@/services/product/productService";
import type {ProductFormData, ProductGalleryImageSelection} from "@/types/productForm";
import type {ProductFormSubmission} from "@/types/productFormSubmission";

/* Fields that can show a message, in page order. */
const VALIDATED_FIELDS = ["front", "name", "category", "tax", "price", "stock"] as const;
type ValidatedField = typeof VALIDATED_FIELDS[number];
type FormErrors = Partial<Record<ValidatedField, string>>;
const fieldId = (field: ValidatedField) => `product-${field}`;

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

  /** Why the last save failed, shown beside the save button. */
  submitError?: string | null;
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

  menuOptions: [],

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
  submitError,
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
  const [errors, setErrors] = useState<FormErrors>({});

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
      setStockInput(stock.toString());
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

  const clearError = (...fields: ValidatedField[]) => {
    setErrors((current) => {
      const next = {...current};
      fields.forEach((field) => delete next[field]);
      return next;
    });
  };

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
    clearError("front");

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
    clearError("price");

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
    clearError("stock");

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

    const hasFrontPhoto = imageFiles.some((image) => image.role === "front" && !image.markedForRemoval);
    const nextErrors: FormErrors = {};
    if (!hasFrontPhoto) nextErrors.front = wording.uploadFrontImage;
    if (!formData.name.trim()) nextErrors.name = `Enter the ${wording.item} name.`;
    if (!formData.category) nextErrors.category = "Choose a category.";
    else if (formData.isAvailable && !selectedTaxCategoryId) {
      nextErrors.tax = allowedTaxClassifications.length > 0
        ? "Choose a tax type."
        : `Turn off “${wording.listedLabel}” to save this ${wording.item} for now.`;
    }
    if (formData.price <= 0) nextErrors.price = "Enter a price above $0.";
    if (wording.countsStock && !stockInput.trim()) nextErrors.stock = "Enter how many you have. Use 0 if you have none.";
    else if (formData.stock < 0) nextErrors.stock = `${wording.stockQuantity} cannot be negative.`;

    setErrors(nextErrors);
    const firstInvalid = VALIDATED_FIELDS.find((field) => nextErrors[field]);
    if (firstInvalid) {
      const element = document.getElementById(fieldId(firstInvalid));
      element?.focus({preventScroll: true});
      (element?.closest("section") && firstInvalid === "front" ? element.closest("section") : element)?.scrollIntoView({block: "center", behavior: "smooth"});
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

    await onSubmit({
      data:
        normalizedData,

      imageFiles:
        gallerySubmission,
    });
  };

  const handleCategoryChange = (nextCategory: string) => {
    const mapping = taxConfiguration.categories.find((category) => category.categoryId === nextCategory);
    const defaultClassification = taxConfiguration.classifications.find((classification) => classification.id === mapping?.defaultTaxCategoryId);
    const requiresConfirmation =
      (mapping?.allowedTaxCategoryIds.length ?? 0) > 1 ||
      defaultClassification?.requiresStoreConfirmation === true;
    setHasUnsavedChanges(true);
    clearError("category", "tax");
    setFormData((current) => ({
      ...current,
      category: nextCategory,
      taxCategoryId: !requiresConfirmation && defaultClassification ? defaultClassification.id : null,
    }));
  };

  const frontPreviewUrl = imageFiles.find((image) => image.role === "front" && !image.markedForRemoval)?.previewUrl ?? "";
  const errorCount = Object.keys(errors).length;
  const barMessage = submitError || (errorCount > 0 ? `${errorCount} ${errorCount === 1 ? "thing needs" : "things need"} your attention` : "");

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <fieldset disabled={loading} className="grid min-w-0 gap-5 lg:grid-cols-3 lg:items-start">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <FormCard title="Photos" description="Clear photos on a plain background sell best.">
            <ProductImageGalleryField images={imageFiles} onChange={handleGalleryChange} disabled={loading} frontInputId={fieldId("front")} frontError={errors.front} />
          </FormCard>

          <FormCard title="Details">
            <FormField id={fieldId("name")} label={`${wording.Item} name`} error={errors.name}>
              {(control) => <input {...control} type="text" value={formData.name} onChange={(event) => {clearError("name"); updateField("name", event.target.value);}} placeholder={wording.namePlaceholder} className={inputClass} />}
            </FormField>

            <FormField id="product-description" label="Description" optional>
              {(control) => <textarea {...control} value={formData.description} onChange={(event) => updateField("description", event.target.value)} rows={4} placeholder={wording.descriptionPlaceholder} className={`${inputClass} h-auto min-h-28 resize-y py-3 sm:h-auto`} />}
            </FormField>

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField id={fieldId("category")} label="Category" error={errors.category}>
                {(control) => (
                  <select {...control} value={formData.category} onChange={(event) => handleCategoryChange(event.target.value)} className={inputClass}>
                    <option value="">Choose a category</option>
                    {categories
                      .filter((category) => categoryStoreKinds(category.storeKinds).includes(wording.kind) || category.id === initialData?.category)
                      .map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                )}
              </FormField>
              {wording.showsBrand && (
                <FormField id="product-brand" label="Brand" optional>
                  {(control) => <input {...control} type="text" value={formData.brand} onChange={(event) => updateField("brand", event.target.value)} onBlur={() => {const brand = titleCaseBrand(formData.brand.trim()); if (brand !== formData.brand) updateField("brand", brand);}} placeholder="e.g., Maggi" className={inputClass} />}
                </FormField>
              )}
            </div>

            {formData.category && (
              <ProductTaxField
                id={fieldId("tax")}
                options={allowedTaxClassifications}
                automatic={defaultTaxClassification}
                needsChoice={needsTaxConfirmation}
                selectedId={selectedTaxCategoryId}
                loading={taxConfigurationLoading}
                loadError={taxConfigurationError}
                error={errors.tax}
                item={wording.item}
                listedLabel={wording.listedLabel}
                onSelect={(id) => {clearError("tax"); updateField("taxCategoryId", id);}}
              />
            )}
          </FormCard>

          <FormCard title={wording.countsStock ? "Price and stock" : "Price and availability"}>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField id={fieldId("price")} label="Price" error={errors.price}>
                {(control) => (
                  <div className="relative">
                    <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">$</span>
                    <input {...control} type="number" inputMode="decimal" step="0.01" min="0" value={priceInput} onChange={(event) => handlePriceChange(event.target.value)} onWheel={(event) => event.currentTarget.blur()} placeholder="14.99" className={`${inputClass} pl-8`} />
                  </div>
                )}
              </FormField>

              {wording.countsStock ? (
                <FormField id={fieldId("stock")} label="How many in stock?" error={errors.stock}>
                  {(control) => <input {...control} type="number" inputMode="numeric" min="0" step="1" value={stockInput} onChange={(event) => handleStockChange(event.target.value)} onWheel={(event) => event.currentTarget.blur()} placeholder="50" className={inputClass} />}
                </FormField>
              ) : (
                <fieldset id={fieldId("stock")} className="min-w-0">
                  <legend className="mb-1.5 text-sm font-medium text-slate-700">{wording.stockQuantity}</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {([true, false] as const).map((answer) => (
                      <label key={answer ? "yes" : "no"} className={`flex h-12 cursor-pointer items-center justify-center rounded-xl border px-3 text-sm font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-500 sm:h-11 ${(formData.stock > 0) === answer ? "border-orange-500 bg-orange-50 text-orange-800" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}>
                        <input type="radio" name="availableToOrder" className="sr-only" checked={(formData.stock > 0) === answer} onChange={() => updateField("stock", restaurantStock(answer))} />
                        {answer ? "Yes" : "No, sold out"}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              {wording.showsSize && (
                  <FormField id="product-size" label="Size" optional hint="For example, 2 lb or 500 ml.">
                    {(control) => (
                      <div className="grid grid-cols-2 gap-2">
                        <input {...control} type="number" inputMode="decimal" min="0" step="0.01" value={sizeValueInput} onChange={(event) => handleSizeValueChange(event.target.value)} onWheel={(event) => event.currentTarget.blur()} placeholder="2" className={inputClass} />
                        <select aria-label={wording.sizeUnit} value={sizeUnit} onChange={(event) => handleSizeUnitChange(event.target.value)} className={inputClass}>
                          {sizeUnits.map((unit) => <option key={unit.value} value={unit.value}>{unit.label}</option>)}
                        </select>
                      </div>
                    )}
                  </FormField>
              )}
              {wording.showsSku && (
                <FormField id="product-sku" label="SKU" optional hint="Your own code for this product.">
                  {(control) => <input {...control} type="text" value={formData.sku} onChange={(event) => updateField("sku", event.target.value)} placeholder={wording.skuPlaceholder} className={`${inputClass} uppercase placeholder:normal-case`} />}
                </FormField>
              )}
            </div>
          </FormCard>

          {/* Restaurant options: proteins, sides, extras */}
          {wording.kind === "restaurant" && (
            <MenuItemOptionsField
              menuOptions={formData.menuOptions}
              onMenuOptionsChange={(options) => updateField("menuOptions", options)}
              legacyGroupIds={formData.optionGroupIds}
              legacySettings={formData.optionGroupSettings}
              allowSpecialInstructions={formData.allowSpecialInstructions}
              onAllowSpecialInstructionsChange={(allowed) => updateField("allowSpecialInstructions", allowed)}
              disabled={loading}
            />
          )}

          <FormCard title="Promotion" description="Optional. Pick one to run an offer.">
            <ProductPromotionSection promotion={formData.promotion} price={formData.price} onChange={(promotion) => updateField("promotion", promotion)} />
          </FormCard>
        </div>

        <div className="min-w-0 space-y-5 lg:sticky lg:top-8">
          <FormCard title="Visibility">
            <SwitchField label={wording.listedLabel} description="Customers can find and order it." checked={formData.isAvailable} onChange={(checked) => {clearError("tax"); updateField("isAvailable", checked);}} />
            <SwitchField label="Featured" description={`Highlight it in your ${wording.business}.`} checked={formData.featured} onChange={(checked) => updateField("featured", checked)} />
          </FormCard>
          <div className="hidden lg:block">
            <ProductPreviewCard data={formData} imageUrl={frontPreviewUrl} itemLabel={wording.Item} showsSize={wording.showsSize} />
          </div>
        </div>
      </fieldset>

      <div className="sticky bottom-3 z-30 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg sm:flex-row sm:items-center sm:justify-end sm:pl-5">
        <p role="status" className={`min-w-0 text-sm sm:mr-auto ${barMessage ? "flex items-start gap-1.5 font-medium text-red-700" : "hidden text-slate-500 sm:block"}`}>
          {barMessage
            ? <><AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> {barMessage}</>
            : hasUnsavedChanges ? "You have unsaved changes" : ""}
        </p>
        <div className="flex gap-3">
          <Link href="/store/products" className={`inline-flex h-12 flex-1 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:h-11 sm:flex-none ${focusRing}`}>Cancel</Link>
          <button type="submit" disabled={loading} className={`inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-orange-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60 sm:h-11 sm:flex-none ${focusRing}`}>
            {loading && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            {loading ? "Saving…" : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
