import {groupCallables} from "../groupCallables";
import {getStoreProductSizeUnits, getStoreProductTaxConfiguration} from "../adminProductCategories";
import {getStoreOptionGroups, mutateStoreOptionGroup} from "../storeOptionGroups";
import {
  getOwnedStoreProduct,
  getOwnedStoreProducts,
  getStoreInventoryAudit,
  mutateStoreProduct,
} from "../storeProducts";
import {endStoreSale, getStoreSales, saveStoreSale} from "../storeSales";

export const storeProducts = groupCallables({
  getOwnedStoreProduct,
  getOwnedStoreProducts,
  getStoreInventoryAudit,
  mutateStoreProduct,
  getStoreOptionGroups,
  mutateStoreOptionGroup,
  getStoreProductSizeUnits,
  getStoreProductTaxConfiguration,
  endStoreSale,
  getStoreSales,
  saveStoreSale,
});
