import type {AdminCategory} from "@/types/adminCatalog";
import type {ProductTaxClassification} from "@/types/productTaxClassification";

/** Turns a name into the short code the server accepts, such as "snack-foods". */
export function codeFromName(name: string, maximum: number): string {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, maximum).replace(/^-+|-+$/g, "");
}

/** The tax types a store can really use in a category. Types that are off do not count. */
export function usableTaxTypes(category: AdminCategory, taxTypes: ProductTaxClassification[]): ProductTaxClassification[] {
  return taxTypes.filter((type) => type.isActive && category.allowedTaxCategoryIds.includes(type.id));
}

/** One line on how products in this category get their tax type, or null when stores cannot sell in it yet. */
export function categoryTaxSummary(category: AdminCategory, taxTypes: ProductTaxClassification[]): string | null {
  const usable = usableTaxTypes(category, taxTypes);
  if (usable.length === 0) return null;
  return usable.length === 1 ? `Tax type: ${usable[0].name}` : `Stores choose from ${usable.length} tax types`;
}

/** Keeps the default tax type valid while types are ticked and unticked. */
export function defaultTaxTypeFor(allowedIds: string[], currentDefault: string | null): string | null {
  return currentDefault && allowedIds.includes(currentDefault) ? currentDefault : allowedIds[0] ?? null;
}

export function matchesText(values: string[], search: string): boolean {
  const text = search.trim().toLowerCase();
  return !text || values.some((value) => value.toLowerCase().includes(text));
}

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/** What is wrong with a category picture, or "". */
export function pictureProblem(file: {type: string; size: number}): string {
  if (!IMAGE_TYPES.includes(file.type)) return "Choose a JPG, PNG, WebP or AVIF picture.";
  return file.size > 3 * 1024 * 1024 ? "Choose a picture smaller than 3 MB." : "";
}
