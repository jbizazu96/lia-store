import {groupCallables} from "../groupCallables";
import {
  createAdminProductSizeUnit,
  createAdminProductCategory,
  createAdminProductTaxClassification,
  deleteAdminProductTaxClassification,
  deleteAdminProductSizeUnit,
  getAdminProductCategories,
  getAdminProductSizeUnits,
  getAdminProductTaxClassifications,
  importAdminProductCategories,
  importAdminProductSizeUnits,
  updateAdminProductCategory,
  updateAdminProductTaxClassification,
} from "../adminProductCategories";

export const adminCatalog = groupCallables({
  createAdminProductSizeUnit,
  createAdminProductCategory,
  createAdminProductTaxClassification,
  deleteAdminProductTaxClassification,
  deleteAdminProductSizeUnit,
  getAdminProductCategories,
  getAdminProductSizeUnits,
  getAdminProductTaxClassifications,
  importAdminProductCategories,
  importAdminProductSizeUnits,
  updateAdminProductCategory,
  updateAdminProductTaxClassification,
});
