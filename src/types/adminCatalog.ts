import type {StoreKind} from "@/config/storeKinds";
import type {ProductTaxClassification} from "@/types/productTaxClassification";

export interface AdminCategory {
  id: string;
  name: string;
  iconUrl: string;
  freshnessEligible: boolean;
  storeKinds?: StoreKind[];
  defaultTaxCategoryId: string | null;
  allowedTaxCategoryIds: string[];
}

export interface SizeUnit {
  id: string;
  label: string;
}

export interface AdminCatalog {
  categories: AdminCategory[];
  taxTypes: ProductTaxClassification[];
}
