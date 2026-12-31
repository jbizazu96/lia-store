import {groupCallables} from "../groupCallables";
import {reindexAdminCatalogSearch} from "../adminCatalogSearchReindex";
import {backfillAdminDeliveryZoneAssignments} from "../adminDeliveryZones";
import {backfillAdminPlatformDailyReports} from "../adminPlatformReportBackfill";
import {
  backfillAdminProductTaxClassifications,
  saveAdminProductCatalogPolicy,
  updateAdminProductSizeUnit,
} from "../adminProductCategories";

export const adminMaintenance = groupCallables({
  backfillAdminDeliveryZoneAssignments,
  backfillAdminProductTaxClassifications,
  backfillAdminPlatformDailyReports,
  reindexAdminCatalogSearch,
  saveAdminProductCatalogPolicy,
  updateAdminProductSizeUnit,
});
