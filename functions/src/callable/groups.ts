import {groupCallables} from "./groupCallables";
import {
  addAdminAccountSupportInternalNote,
  assignAdminAccountSupportRequest,
  createAccountSupportRequest,
  createPublicSupportRequest,
  getAdminAccountSupportConversation,
  getAdminAccountSupportRequests,
  getAdminSupportAssignees,
  respondAdminAccountSupportRequest,
} from "./accountSupport";
import {
  decideAdminAccountDeletionRequest,
  getAdminAccountDeletionRequest,
  getAdminAccountDeletionRequests,
  reinstateAdminAccountDeletionRequest,
  retryAdminAccountDeletionRequest,
} from "./adminAccountDeletion";
import {getAdminAuditLogs} from "./adminAuditLogs";
import {reindexAdminCatalogSearch} from "./adminCatalogSearchReindex";
import {
  getAdminCommissionSettings,
  getAdminMarketplacePricingPolicy,
  saveAdminDefaultDriverCommission,
  saveAdminDefaultStoreCommission,
  saveAdminMarketplacePricingPolicy,
  saveAdminStoreCommissionOverride,
} from "./adminCommissionSettings";
import {
  decideAdminOrderZoneRequest,
  getAdminCustomer,
  getAdminCustomers,
  setAdminCustomerSuspension,
} from "./adminCustomerManagement";
import {
  addAdminDeliveryZoneCity,
  backfillAdminDeliveryZoneAssignments,
  createAdminDeliveryZone,
  deleteAdminDeliveryZone,
  getAdminDeliveryZonePricing,
  getAdminDeliveryZones,
  removeAdminDeliveryZoneCity,
  resetAdminDeliveryZonePricing,
  saveAdminDeliveryZonePricing,
  setAdminAccountZoneAssignment,
  updateAdminDeliveryZone,
} from "./adminDeliveryZones";
import {
  getAdminDriverApplicationPolicy,
  saveAdminDriverApplicationPolicy,
} from "./adminDriverApplicationSettings";
import {getAdminFinanceOverview, getAdminLiaFinanceReport, getAdminMoneyRecords} from "./adminFinancialOperations";
import {
  clearAdminNotifications,
  getAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from "./adminNotifications";
import {
  getAdminDailyFinanceReports,
  getAdminOperationalControls,
  getAdminOperationsOverview,
  retryAdminFailedJob,
  runAdminDailyFinancialReconciliation,
  saveAdminOperationalControls,
  searchAdminWorkspace,
} from "./adminOperations";
import {getAdminOrderDeliveryPolicy, saveAdminOrderDeliveryPolicy} from "./adminOrderDeliverySettings";
import {getAdminDeliveryProof, getAdminOrder, getAdminOrders} from "./adminOrderOperations";
import {getAdminOrderSupportRequest, respondAdminOrderSupportRequest} from "./adminOrderSupport";
import {backfillAdminPlatformDailyReports} from "./adminPlatformReportBackfill";
import {getAdminPlatformReport} from "./adminPlatformReports";
import {
  backfillAdminProductTaxClassifications,
  createAdminProductCategory,
  createAdminProductSizeUnit,
  createAdminProductTaxClassification,
  deleteAdminProductSizeUnit,
  deleteAdminProductTaxClassification,
  getAdminProductCatalogPolicy,
  getAdminProductCategories,
  getAdminProductSizeUnits,
  getAdminProductTaxClassifications,
  getStoreProductSizeUnits,
  getStoreProductTaxConfiguration,
  importAdminProductCategories,
  importAdminProductSizeUnits,
  saveAdminProductCatalogPolicy,
  updateAdminProductCategory,
  updateAdminProductSizeUnit,
  updateAdminProductTaxClassification,
  uploadAdminProductCategoryIcon,
} from "./adminProductCategories";
import {decideAdminRefundClaim, getAdminRefundClaim, getAdminRefundClaims} from "./adminRefundClaims";
import {
  getAdminStoreApplicationPolicy,
  saveAdminStoreApplicationPolicy,
} from "./adminStoreApplicationSettings";
import {uploadAdminStoreBrandingImage} from "./adminStoreBranding";
import {createAdminUser, deleteAdminUser, getAdminUsers, updateAdminUser} from "./adminUsers";
import {
  activateAdminStore,
  decideAdminApplication,
  decideAdminApplicationDocument,
  getAdminDriverApplication,
  getAdminDriverApplications,
  getAdminStoreApplication,
  getAdminStoreApplications,
  getAdminWorkspaceEntry,
  getAdminWorkspaceOverview,
  setAdminDriverApproval,
  setAdminDriverApprovedRadius,
  setAdminDriverSuspension,
  setAdminStoreApproval,
  setAdminStoreKind,
  setAdminStoreSuspension,
} from "./adminWorkspace";
import {
  requestPasswordResetEmail,
  requestVerificationEmail,
  requestVerificationEmailByAddress,
} from "./authEmail";
import {clearCustomerCart, repeatCustomerOrder, saveCustomerCart} from "./customerCart";
import {getCustomerDeliveryProof} from "./customerDeliveryProof";
import {acceptCustomerTerms} from "./customerLegal";
import {
  beginCustomerProfileImageUpload,
  deleteCustomerDefaultAddress,
  getCustomerProfile,
  saveCustomerDefaultAddress,
  setCustomerStoreFavorite,
  updateCustomerNotificationPreferences,
  updateCustomerProfile,
} from "./customerProfile";
import {getCustomerStoreProductPreview, getCustomerStoreProducts} from "./customerStoreProducts";
import {getCustomerStoreReview, submitCustomerStoreReview} from "./customerStoreReviews";
import {
  completeDriverOnboarding,
  getDriverOnboardingDraft,
  prepareDriverImageUpload,
  saveDriverAddressAndServiceArea,
  saveDriverAgreement,
  saveDriverDocuments,
  saveDriverPersonalInformation,
  saveDriverVehicleInformation,
} from "./driverOnboarding";
import {
  createDriverStripeOnboardingLink,
  createOrRetrieveDriverStripeAccount,
  getDriverStripeAccountStatus,
} from "./driverStripeConnect";
import {
  getDriverWorkspaceEntry,
  getDriverWorkspacePayments,
  getDriverWorkspaceSummary,
  reopenRejectedDriverApplication,
  submitDriverDocumentReplacement,
  updateDriverWorkspaceProfile,
} from "./driverWorkspace";
import {deleteAdminHomePromotion, getAdminHomePromotions, getAdminHomeTopCard, saveAdminHomePromotion, saveAdminHomePromotionLayout, saveAdminHomeTopCard} from "./homePromotions";
import {
  archiveAdminLegalDocument,
  createAdminLegalDocumentDraft,
  deleteAdminLegalDocumentDraft,
  getAdminLegalDocuments,
  publishAdminLegalDocument,
  updateAdminLegalDocumentDraft,
} from "./legalDocuments";
import {
  deactivateNotificationDevice,
  getNotificationDeviceStatus,
  registerNotificationDevice,
  sendTestNotification,
} from "./notificationDevice";
import {createCustomerOrderSupportRequest, getCustomerOrderSupportRequest} from "./orderSupport";
import {createCustomerOrderZoneRequest} from "./orderZoneRequests";
import {
  beginCustomerRefundClaimEvidenceUpload,
  createCustomerRefundClaim,
  getCustomerRefundClaim,
} from "./refundClaims";
import {cancelAccountDeletion, requestAccountDeletion} from "./requestAccountDeletion";
import {
  deleteAdminStoreContract,
  finalizeAdminStoreContractUpload,
  getAdminStoreContractPreview,
  getAdminStoreContracts,
  getStoreOwnerContractPreview,
  getStoreOwnerContracts,
  prepareAdminStoreContractUpload,
} from "./storeContracts";
import {
  acceptStoreMerchantAgreement,
  completeStoreOnboarding,
  ensureStoreOnboardingDraft,
  getStoreOnboardingDraft,
  reopenRejectedStoreApplication,
  saveStoreOnboardingBusinessInformation,
  saveStoreOnboardingOwner,
  saveStoreOnboardingSchedule,
  saveStoreOnboardingStoreInformation,
} from "./storeOnboarding";
import {getStoreOptionGroups, mutateStoreOptionGroup} from "./storeOptionGroups";
import {
  failStoreProductGalleryImageUpload,
  getOwnedStoreProductImages,
  prepareStoreProductGalleryImage,
} from "./storeProductGallery";
import {
  getOwnedStoreProduct,
  getOwnedStoreProducts,
  getStoreInventoryAudit,
  mutateStoreProduct,
} from "./storeProducts";
import {endStoreSale, getAdminStoreSales, getStoreSales, saveStoreSale, setAdminStoreSale} from "./storeSales";
import {
  createStoreStaffUser,
  deleteStoreStaffUser,
  getStoreStaffUsers,
  updateStoreStaffUser,
} from "./storeStaff";
import {
  createOrRetrieveStoreStripeAccount,
  createStoreStripeOnboardingLink,
  getStoreStripeAccountStatus,
} from "./storeStripeConnect";
import {
  getStoreSettingsAudit,
  getStoreWorkspaceAnalytics,
  getStoreWorkspaceDashboard,
  getStoreWorkspaceFinancials,
  getStoreWorkspaceOrder,
  getStoreWorkspaceOrders,
  getStoreWorkspacePayouts,
  getStoreWorkspaceSettings,
  saveStoreWorkspaceSchedule,
  saveStoreWorkspaceSettings,
} from "./storeWorkspace";
import {deleteProductGalleryImage} from "../images/deleteProductGalleryImage";
import {completeCustomerPickup, getCustomerPickupCode} from "../orders/pickupFulfillmentService";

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

export const adminZones = groupCallables({
  addAdminDeliveryZoneCity,
  createAdminDeliveryZone,
  deleteAdminDeliveryZone,
  getAdminDeliveryZonePricing,
  getAdminDeliveryZones,
  removeAdminDeliveryZoneCity,
  resetAdminDeliveryZonePricing,
  saveAdminDeliveryZonePricing,
  setAdminAccountZoneAssignment,
  updateAdminDeliveryZone,
});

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

export const adminMaintenance = groupCallables({
  backfillAdminDeliveryZoneAssignments,
  backfillAdminProductTaxClassifications,
  backfillAdminPlatformDailyReports,
  reindexAdminCatalogSearch,
  saveAdminProductCatalogPolicy,
  updateAdminProductSizeUnit,
});

export const adminApplications = groupCallables({
  getAdminStoreApplications,
  getAdminDriverApplications,
  getAdminStoreApplication,
  getAdminDriverApplication,
  decideAdminApplicationDocument,
  decideAdminApplication,
  setAdminDriverApprovedRadius,
  setAdminStoreApproval,
  setAdminDriverApproval,
  setAdminStoreSuspension,
  setAdminDriverSuspension,
  activateAdminStore,
  setAdminStoreKind,
});

export const adminContracts = groupCallables({
  deleteAdminStoreContract,
  finalizeAdminStoreContractUpload,
  getAdminStoreContractPreview,
  getAdminStoreContracts,
  prepareAdminStoreContractUpload,
});

export const adminImages = groupCallables({
  uploadAdminStoreBrandingImage,
  uploadAdminProductCategoryIcon,
});

export const adminNotifications = groupCallables({
  clearAdminNotifications,
  getAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
});

export const adminTeam = groupCallables({
  createAdminUser,
  deleteAdminUser,
  getAdminUsers,
  updateAdminUser,
});

export const adminDeletions = groupCallables({
  decideAdminAccountDeletionRequest,
  getAdminAccountDeletionRequest,
  getAdminAccountDeletionRequests,
  retryAdminAccountDeletionRequest,
  reinstateAdminAccountDeletionRequest,
});

export const adminReports = groupCallables({
  getAdminFinanceOverview,
  getAdminMoneyRecords,
  getAdminLiaFinanceReport,
  getAdminPlatformReport,
  getAdminDailyFinanceReports,
  runAdminDailyFinancialReconciliation,
});

export const adminOperations = groupCallables({
  getAdminWorkspaceEntry,
  getAdminWorkspaceOverview,
  getAdminOperationsOverview,
  retryAdminFailedJob,
  searchAdminWorkspace,
  getAdminAuditLogs,
});

export const adminOrders = groupCallables({
  getAdminDeliveryProof,
  getAdminOrder,
  getAdminOrders,
  getAdminOrderSupportRequest,
  respondAdminOrderSupportRequest,
  getAdminRefundClaim,
  getAdminRefundClaims,
  decideAdminRefundClaim,
});

export const adminCustomers = groupCallables({
  decideAdminOrderZoneRequest,
  getAdminCustomer,
  getAdminCustomers,
  setAdminCustomerSuspension,
});

export const adminPromotions = groupCallables({
  deleteAdminHomePromotion,
  getAdminHomePromotions,
  getAdminHomeTopCard,
  saveAdminHomePromotion,
  saveAdminHomePromotionLayout,
  saveAdminHomeTopCard,
  getAdminStoreSales,
  setAdminStoreSale,
});

export const adminLegal = groupCallables({
  archiveAdminLegalDocument,
  createAdminLegalDocumentDraft,
  deleteAdminLegalDocumentDraft,
  getAdminLegalDocuments,
  publishAdminLegalDocument,
  updateAdminLegalDocumentDraft,
});

export const adminSupport = groupCallables({
  getAdminAccountSupportRequests,
  getAdminAccountSupportConversation,
  respondAdminAccountSupportRequest,
  assignAdminAccountSupportRequest,
  getAdminSupportAssignees,
  addAdminAccountSupportInternalNote,
});

export const storeOnboarding = groupCallables({
  acceptStoreMerchantAgreement,
  completeStoreOnboarding,
  ensureStoreOnboardingDraft,
  getStoreOnboardingDraft,
  reopenRejectedStoreApplication,
  saveStoreOnboardingBusinessInformation,
  saveStoreOnboardingOwner,
  saveStoreOnboardingSchedule,
  saveStoreOnboardingStoreInformation,
});

export const stripeAccount = groupCallables({
  createOrRetrieveStoreStripeAccount,
  createStoreStripeOnboardingLink,
  getStoreStripeAccountStatus,
  createDriverStripeOnboardingLink,
  createOrRetrieveDriverStripeAccount,
  getDriverStripeAccountStatus,
});

export const storeStaff = groupCallables({
  createStoreStaffUser,
  deleteStoreStaffUser,
  getStoreStaffUsers,
  updateStoreStaffUser,
});

export const storeReports = groupCallables({
  getStoreWorkspaceDashboard,
  getStoreWorkspaceFinancials,
  getStoreWorkspaceAnalytics,
  getStoreWorkspacePayouts,
});

export const storeOrders = groupCallables({
  getStoreWorkspaceOrder,
  getStoreWorkspaceOrders,
});

export const storeSettings = groupCallables({
  getStoreWorkspaceSettings,
  getStoreSettingsAudit,
  saveStoreWorkspaceSchedule,
  saveStoreWorkspaceSettings,
  getStoreOwnerContracts,
  getStoreOwnerContractPreview,
});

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

export const storeGallery = groupCallables({
  failStoreProductGalleryImageUpload,
  getOwnedStoreProductImages,
  prepareStoreProductGalleryImage,
  deleteProductGalleryImage,
});

export const driverOnboarding = groupCallables({
  completeDriverOnboarding,
  getDriverOnboardingDraft,
  prepareDriverImageUpload,
  saveDriverAddressAndServiceArea,
  saveDriverAgreement,
  saveDriverDocuments,
  saveDriverPersonalInformation,
  saveDriverVehicleInformation,
  reopenRejectedDriverApplication,
});

export const driverWorkspace = groupCallables({
  getDriverWorkspaceEntry,
  getDriverWorkspaceSummary,
  getDriverWorkspacePayments,
  submitDriverDocumentReplacement,
  updateDriverWorkspaceProfile,
});

export const customerProfile = groupCallables({
  beginCustomerProfileImageUpload,
  deleteCustomerDefaultAddress,
  getCustomerProfile,
  saveCustomerDefaultAddress,
  setCustomerStoreFavorite,
  updateCustomerNotificationPreferences,
  updateCustomerProfile,
  acceptCustomerTerms,
});

export const customerCart = groupCallables({
  clearCustomerCart,
  saveCustomerCart,
  repeatCustomerOrder,
});

export const customerProducts = groupCallables({
  getCustomerStoreProductPreview,
  getCustomerStoreProducts,
});

export const orderHelp = groupCallables({
  createCustomerOrderSupportRequest,
  getCustomerOrderSupportRequest,
  beginCustomerRefundClaimEvidenceUpload,
  createCustomerRefundClaim,
  getCustomerRefundClaim,
  getCustomerStoreReview,
  submitCustomerStoreReview,
  getCustomerDeliveryProof,
});

export const pickupCode = groupCallables({
  getCustomerPickupCode,
  completeCustomerPickup,
});

export const accountEmail = groupCallables({
  requestPasswordResetEmail,
  requestVerificationEmail,
  requestVerificationEmailByAddress,
});

export const accountDeletion = groupCallables({
  requestAccountDeletion,
  cancelAccountDeletion,
});

export const notificationDevice = groupCallables({
  deactivateNotificationDevice,
  getNotificationDeviceStatus,
  registerNotificationDevice,
  sendTestNotification,
});

export const supportRequest = groupCallables({
  createAccountSupportRequest,
  createPublicSupportRequest,
  createCustomerOrderZoneRequest,
});
