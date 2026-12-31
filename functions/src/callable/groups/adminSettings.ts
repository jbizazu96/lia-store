import {groupCallables} from "../groupCallables";
import {
  getAdminCommissionSettings,
  getAdminMarketplacePricingPolicy,
  saveAdminDefaultDriverCommission,
  saveAdminMarketplacePricingPolicy,
  saveAdminDefaultStoreCommission,
  saveAdminStoreCommissionOverride,
} from "../adminCommissionSettings";
import {getAdminDriverApplicationPolicy, saveAdminDriverApplicationPolicy} from "../adminDriverApplicationSettings";
import {getAdminOperationalControls, saveAdminOperationalControls} from "../adminOperations";
import {getAdminOrderDeliveryPolicy, saveAdminOrderDeliveryPolicy} from "../adminOrderDeliverySettings";
import {getAdminProductCatalogPolicy} from "../adminProductCategories";
import {getAdminStoreApplicationPolicy, saveAdminStoreApplicationPolicy} from "../adminStoreApplicationSettings";

/*
 * One published function per section. To add an action, add it to a group here
 * and to the same group in shared/config/functionGroups.ts; a test compares them.
 */
export const adminSettings = groupCallables({
  getAdminCommissionSettings,
  getAdminMarketplacePricingPolicy,
  saveAdminDefaultDriverCommission,
  saveAdminMarketplacePricingPolicy,
  saveAdminDefaultStoreCommission,
  saveAdminStoreCommissionOverride,
  getAdminStoreApplicationPolicy,
  saveAdminStoreApplicationPolicy,
  getAdminDriverApplicationPolicy,
  saveAdminDriverApplicationPolicy,
  getAdminOrderDeliveryPolicy,
  saveAdminOrderDeliveryPolicy,
  getAdminOperationalControls,
  saveAdminOperationalControls,
  getAdminProductCatalogPolicy,
});
