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
