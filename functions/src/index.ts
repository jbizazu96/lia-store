
import Stripe from "stripe";

export {deliverQueuedEmail, retryQueuedEmails} from "./email/resendEmailDelivery";
export {resendEmailWebhook} from "./email/resendWebhook";
export {requestPasswordResetEmail, requestVerificationEmail, requestVerificationEmailByAddress} from "./callable/authEmail";

import {
  defineSecret,
} from "firebase-functions/params";
import { accountDeletionScheduler } from "./accountDeletion/accountDeletionScheduler";
import {
  cancelAccountDeletion,
  requestAccountDeletion,
} from "./callable/requestAccountDeletion";
import {
  initializeUserProfile,
} from "./callable/initializeUserProfile";
import { driverApproved } from "./triggers/driverApproved";
import * as admin from "firebase-admin";
import {onCall, HttpsError} from "firebase-functions/v2/https";
import {onSchedule} from "firebase-functions/v2/scheduler";
import {getFirestore} from "firebase-admin/firestore";
import {requireActiveAdmin} from "./admin/adminAuthorizationService";
import { shipdayWebhook } from "./webhooks/shipdayWebhook";
import { stripeConnectWebhook } from "./webhooks/stripeConnectWebhook";
import {
  prepareCheckoutPayment,
} from "./payment/checkout/prepareCheckoutPayment";
export {estimateCheckoutTax} from "./payment/tax/estimateCheckoutTax";
export {getCustomerPickupCode, completeCustomerPickup} from "./orders/pickupFulfillmentService";
import {
  getStoreDeliveryRoutes,
} from "./delivery/getStoreDeliveryRoutes";
export {
  createDriverStripeOnboardingLink,
  createOrRetrieveDriverStripeAccount,
  getDriverStripeAccountStatus,
} from "./callable/driverStripeConnect";
export {
  completeDriverOnboarding,
  getDriverOnboardingDraft,
  prepareDriverImageUpload,
  saveDriverAddressAndServiceArea,
  saveDriverAgreement,
  saveDriverDocuments,
  saveDriverPersonalInformation,
  saveDriverVehicleInformation,
} from "./callable/driverOnboarding";
export {
  getDriverWorkspaceEntry,
  reopenRejectedDriverApplication,
  getDriverWorkspaceSummary,
  getDriverWorkspacePayments,
  markDriverWorkspaceNotificationRead,
  submitDriverDocumentReplacement,
  updateDriverWorkspaceProfile,
} from "./callable/driverWorkspace";
export {
  getAdminWorkspaceEntry,
  getAdminWorkspaceOverview,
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
  backfillAdminStoreKinds,
} from "./callable/adminWorkspace";
export {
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
} from "./callable/adminDeliveryZones";
export {
  clearAdminNotifications,
  getAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from "./callable/adminNotifications";
export {
  createAdminUser,
  deleteAdminUser,
  getAdminUsers,
  updateAdminUser,
} from "./callable/adminUsers";
export {
  createStoreStaffUser,
  deleteStoreStaffUser,
  getStoreStaffUsers,
  updateStoreStaffUser,
} from "./callable/storeStaff";
export {
  createAdminProductSizeUnit,
  createAdminProductCategory,
  createAdminProductTaxClassification,
  backfillAdminProductTaxClassifications,
  deleteAdminProductTaxClassification,
  deleteAdminProductSizeUnit,
  getAdminProductCategories,
  getAdminProductCatalogPolicy,
  getAdminProductSizeUnits,
  getAdminProductTaxClassifications,
  getStoreProductSizeUnits,
  getStoreProductTaxConfiguration,
  importAdminProductCategories,
  importAdminProductSizeUnits,
  saveAdminProductCatalogPolicy,
  updateAdminProductSizeUnit,
  updateAdminProductCategory,
  updateAdminProductTaxClassification,
  uploadAdminProductCategoryIcon,
} from "./callable/adminProductCategories";
export {
  decideAdminAccountDeletionRequest,
  getAdminAccountDeletionRequest,
  getAdminAccountDeletionRequests,
  retryAdminAccountDeletionRequest,
  reinstateAdminAccountDeletionRequest,
} from "./callable/adminAccountDeletion";
export {
  getAdminOrder,
  getAdminOrders,
} from "./callable/adminOrderOperations";
export {
  getAdminFinanceOverview,
  getAdminLiaFinanceReport,
} from "./callable/adminFinancialOperations";
export {
  getAdminOperationsOverview,
  retryAdminFailedJob,
  searchAdminWorkspace,
  runAdminDailyFinancialReconciliation,
  getAdminDailyFinanceReports,
  reconcileDailyFinances,
  getAdminOperationalControls,
  saveAdminOperationalControls,
} from "./callable/adminOperations";
export {
  getAdminCommissionSettings,
  getAdminMarketplacePricingPolicy,
  saveAdminDefaultDriverCommission,
  saveAdminMarketplacePricingPolicy,
  saveAdminDefaultStoreCommission,
  saveAdminStoreCommissionOverride,
} from "./callable/adminCommissionSettings";
export {
  getAdminStoreApplicationPolicy,
  saveAdminStoreApplicationPolicy,
} from "./callable/adminStoreApplicationSettings";
export {
  getAdminDriverApplicationPolicy,
  saveAdminDriverApplicationPolicy,
} from "./callable/adminDriverApplicationSettings";
export {
  getAdminOrderDeliveryPolicy,
  saveAdminOrderDeliveryPolicy,
} from "./callable/adminOrderDeliverySettings";
export {
  decideAdminOrderZoneRequest,
  getAdminCustomer,
  getAdminCustomers,
  setAdminCustomerSuspension,
} from "./callable/adminCustomerManagement";
export {
  getAdminPlatformReport,
} from "./callable/adminPlatformReports";
export {
  backfillAdminPlatformDailyReports,
} from "./callable/adminPlatformReportBackfill";
export {
  getAdminAuditLogs,
} from "./callable/adminAuditLogs";
export {
  reindexAdminCatalogSearch,
} from "./callable/adminCatalogSearchReindex";
export {getMarketplacePricing} from "./callable/marketplacePricing";
export {
  reportClientError,
} from "./callable/clientErrorReports";
export {
  deleteAdminHomePromotion,
  getAdminHomePromotions,
  getCustomerHomePromotions,
  saveAdminHomePromotion,
} from "./callable/homePromotions";
export {homePromotionCustomerNotifications} from "./triggers/homePromotionCustomerNotifications";
export {
  clearCustomerCart,
  repeatCustomerOrder,
  saveCustomerCart,
} from "./callable/customerCart";
export {
  getCustomerStoreReview,
  submitCustomerStoreReview,
} from "./callable/customerStoreReviews";
export {
  getCustomerStoreProductPreview,
  getCustomerStoreProducts,
} from "./callable/customerStoreProducts";
export {
  getOwnedStoreProduct,
  getOwnedStoreProducts,
  getStoreInventoryAudit,
  mutateStoreProduct,
} from "./callable/storeProducts";
export {getStoreOptionGroups, mutateStoreOptionGroup} from "./callable/storeOptionGroups";
export {
  failStoreProductGalleryImageUpload,
  getOwnedStoreProductImages,
  prepareStoreProductGalleryImage,
} from "./callable/storeProductGallery";
export {
  beginCustomerProfileImageUpload,
  deleteCustomerDefaultAddress,
  getCustomerFavoriteStores,
  getCustomerProfile,
  saveCustomerRecentSearch,
  saveCustomerDefaultAddress,
  setCustomerStoreFavorite,
  updateCustomerNotificationPreferences,
  updateCustomerProfile,
} from "./callable/customerProfile";
export {
  getCurrentAccount,
} from "./callable/currentAccount";
export {getCustomerStartup} from "./callable/customerStartup";
export {getCustomerOrderMetrics, customerOrderMetricsSync} from "./callable/customerOrderMetrics";
export {acceptCustomerTerms, getCustomerTermsStatus} from "./callable/customerLegal";
export {
  archiveAdminLegalDocument,
  createAdminLegalDocumentDraft,
  deleteAdminLegalDocumentDraft,
  getAdminLegalDocuments,
  getPublicLegalDocument,
  publishAdminLegalDocument,
  updateAdminLegalDocumentDraft,
} from "./callable/legalDocuments";
export {
  acceptStoreMerchantAgreement,
  completeStoreOnboarding,
  ensureStoreOnboardingDraft,
  getStoreOnboardingDraft,
  reopenRejectedStoreApplication,
  saveStoreOnboardingBusinessInformation,
  saveStoreOnboardingOwner,
  saveStoreOnboardingSchedule,
  saveStoreOnboardingStoreInformation,
} from "./callable/storeOnboarding";
export {
  createOrRetrieveStoreStripeAccount,
  createStoreStripeOnboardingLink,
  getStoreStripeAccountStatus,
} from "./callable/storeStripeConnect";
export {
  getStoreWorkspaceEntry,
  getStoreWorkspaceDashboard,
  getStoreWorkspaceFinancials,
  getStoreWorkspaceAnalytics,
  getStoreWorkspacePayouts,
  getStoreWorkspaceOrder,
  getStoreWorkspaceOrders,
  getStoreWorkspaceSettings,
  getStoreSettingsAudit,
  saveStoreWorkspaceSchedule,
  saveStoreWorkspaceSettings,
} from "./callable/storeWorkspace";
export {
  uploadAdminStoreBrandingImage,
} from "./callable/adminStoreBranding";
export {
  deleteAdminStoreContract,
  finalizeAdminStoreContractUpload,
  getAdminStoreContractPreview,
  getAdminStoreContracts,
  getStoreOwnerContractPreview,
  getStoreOwnerContracts,
  prepareAdminStoreContractUpload,
} from "./callable/storeContracts";
export {
  onAccountDeletionChange,
  onDriverChange,
  onOrderChange,
  onOrderSupportChange,
  onPaymentRefundChange,
  onPaymentTransferChange,
  onProductChange,
  onRefundClaimChange,
  onStoreChange,
  onUserChange,
} from "./triggers/documentChanges";
export {dailyCleanup} from "./scheduler/dailyCleanup";
export {hourlyReminders} from "./scheduler/hourlyReminders";
export {syncShipday} from "./scheduler/syncShipday";
export { processStoreImage } from "./images/processStoreImage";
export {
  productPublicGalleryImageSync,
} from "./triggers/productPublicProfileSync";
export { processDriverImage } from "./images/processDriverImage";
export {
  processCustomerProfileImage,
} from "./images/processCustomerProfileImage";
export {
  marketplaceSettlementOnOrderCompleted,
} from "./triggers/marketplaceSettlementOnOrderCompleted";
export {
  storeSettlementPerformanceSummarySync,
} from "./triggers/storePerformanceSummaries";

export {
  reconcileMarketplaceSettlements,
} from "./scheduler/reconcileMarketplaceSettlements";

export {
  processMarketplaceTransfers,
} from "./scheduler/processMarketplaceTransfers";

export {
  processMarketplaceRefunds,
} from "./scheduler/processMarketplaceRefunds";
export {
  reconcileStripeTaxRefunds,
} from "./scheduler/reconcileStripeTaxRefunds";

export {
  processEligibleMarketplaceRefund,
} from "./triggers/processEligibleMarketplaceRefund";
export {storeCancelledOrderRefund} from "./triggers/storeCancelledOrderRefund";

/*
  Initialize the Firebase Admin SDK once.

  Cloud Functions uses the Admin SDK because it runs
  on the server and can safely update protected data.
*/
/*
  Some exported modules initialize Admin while they are being loaded.
  Guard this call so module-import order can never initialize the default
  Firebase app twice.
*/
if (admin.apps.length === 0) {
  admin.initializeApp();
}

/*
  This project uses a Firestore database with the ID "default".

  The frontend also passes this same database ID in src/lib/firebase.ts.
  Keeping both sides pointed at the same database prevents writes from
  going to a different Firestore database by mistake.
*/
const db = getFirestore("default");

/*
  Stripe secret used by the account deletion scheduler.

  The secret is injected by Firebase Secret Manager only into functions
  that explicitly declare it in their `secrets` configuration.
*/
const stripeSecretKey =
  defineSecret(
    "STRIPE_SECRET_KEY"
  );

/*
  FUNCTION 1: syncEmailVerification (Callable Function)

  This function is called by the frontend after a user clicks their email
  verification link.

  Flow:
  1. Frontend applies the action code (applyActionCode)
  2. Frontend calls this function as the authenticated user
  3. This function verifies that user's email in Firebase Auth
  4. Updates Firestore to mark emailVerified: true

  This is the primary method for syncing verification status.
*/
export const syncEmailVerification = onCall(
  {
    region: "us-central1",
    maxInstances: 10,
  },
  async (request) => {
    // Check authentication
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "You must be logged in to call this function."
      );
    }

    try {
      /*
        Only synchronize the authenticated caller. Accepting an email from
        the browser would let one signed-in user target another profile.
      */
      const user = await admin.auth().getUser(request.auth.uid);

      // Double-check that the email is actually verified in Firebase Auth
      if (!user.emailVerified) {
        throw new HttpsError(
          "failed-precondition",
          "Email has not been verified in Firebase Auth yet."
        );
      }

      const userReference = db
        .collection("users")
        .doc(request.auth.uid);
      const userProfile = await userReference.get();

      /*
       * Master and staff administrators are intentionally provisioned only
       * under admins/{uid}. A verified administrator has nothing to sync in
       * users/{uid}; validate the admin record and return without creating an
       * ordinary application profile.
       */
      if (!userProfile.exists) {
        await requireActiveAdmin(request);
        return {
          success: true,
          uid: user.uid,
          email: user.email,
          emailVerified: true,
          updatedAt: new Date().toISOString(),
        };
      }

      // Update Firestore
      await userReference.update({
          emailVerified: true,
          emailVerifiedAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

      console.log(`✅ Firestore updated for user: ${user.uid} (${user.email})`);

      return {
        success: true,
        uid: user.uid,
        email: user.email,
        emailVerified: true,
        updatedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error("❌ Error in syncEmailVerification:", error);

      if (error instanceof HttpsError) {
        throw error;
      }

      // Handle specific Firebase Auth errors
      const err = error as {code?: string; message?: string};
      if (err.code === "auth/user-not-found") {
        throw new HttpsError(
          "not-found",
          "No user found with this email address."
        );
      }

      // Re-throw other errors
      throw new HttpsError(
        "internal",
        err.message || "Failed to sync email verification status."
      );
    }
  }
);

export {
  updateOrderStatus,
} from "./orders/updateOrderStatus";
export { shipdayWebhook };
export { stripeConnectWebhook };
export {
  stripePaymentWebhook,
} from "./webhooks/stripePaymentWebhook";
export { remindStoreOrders } from "./scheduler/remindStoreOrders";
export {
  prepareCheckoutPayment,
};
export {
  getStoreDeliveryRoutes,
};
export {
  processProductImage,
} from "./images/processProductImage";
export {
  deleteProductImages,
} from "./images/deleteProductImages";
export {
  deleteProductGalleryImage,
} from "./images/deleteProductGalleryImage";
export {
  pollClaidImageJobs,
} from "./claid/pollClaidImageJobs";
export { driverApproved };
export {
  cancelAccountDeletion,
  requestAccountDeletion,
};
export {
  beginCustomerRefundClaimEvidenceUpload,
  createCustomerRefundClaim,
  getCustomerRefundClaim,
} from "./callable/refundClaims";
export {
  decideAdminRefundClaim,
  getAdminRefundClaim,
  getAdminRefundClaims,
} from "./callable/adminRefundClaims";
export {
  createCustomerOrderSupportRequest,
  getCustomerOrderSupportRequest,
} from "./callable/orderSupport";
export {createCustomerOrderZoneRequest} from "./callable/orderZoneRequests";
export {
  getCustomerDeliveryProof,
} from "./callable/customerDeliveryProof";
export {
  deactivateNotificationDevice,
  getNotificationDeviceStatus,
  registerNotificationDevice,
  sendTestNotification,
} from "./callable/notificationDevice";
export {processUserNotificationBatch} from "./callable/userNotifications";
export {
  getAdminOrderSupportRequest,
  respondAdminOrderSupportRequest,
} from "./callable/adminOrderSupport";
export {
  createAccountSupportRequest,
  createPublicSupportRequest,
  getAdminAccountSupportRequests,
  getAdminAccountSupportConversation,
  respondAdminAccountSupportRequest,
  assignAdminAccountSupportRequest,
  getAdminSupportAssignees,
  addAdminAccountSupportInternalNote,
} from "./callable/accountSupport";
export {accountSupportRequestCreated} from "./triggers/accountSupportNotifications";
export {
  initializeUserProfile,
};
export const processAccountDeletionRequests =
  onSchedule(
    {
      /* Once a week: Monday at 5 AM. */
      schedule: "0 5 * * 1",
      timeZone: "America/Chicago",
      region: "us-central1",
      memory: "512MiB",
      timeoutSeconds: 540,

      secrets: [
        stripeSecretKey,
      ],
    },
    async () => {
      console.log(
        "Starting account deletion scheduler..."
      );

      const stripe =
        new Stripe(
          stripeSecretKey.value()
        );

      await accountDeletionScheduler.run({
        stripe,
      });

      console.log(
        "Account deletion scheduler completed."
      );
    }
  );
