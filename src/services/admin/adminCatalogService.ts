import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminCatalog} from "@/types/adminCatalog";

/** Categories and tax types depend on each other, so they load together. */
export async function getAdminCatalog(): Promise<AdminCatalog> {
  const [{categories}, {classifications}] = await Promise.all([
    adminWorkspaceClientService.getProductCategories(),
    adminWorkspaceClientService.getProductTaxClassifications(),
  ]);
  return {categories, taxTypes: classifications};
}

/** The same as the page showed it last. */
export function lastAdminCatalog(): AdminCatalog | null {
  const categories = adminWorkspaceClientService.getProductCategories.last()?.categories;
  const taxTypes = adminWorkspaceClientService.getProductTaxClassifications.last()?.classifications;
  return categories && taxTypes ? {categories, taxTypes} : null;
}
