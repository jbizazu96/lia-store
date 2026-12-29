
import Stripe from "stripe";

export {deliverQueuedEmail, retryQueuedEmails} from "./email/resendEmailDelivery";
export {resendEmailWebhook} from "./email/resendWebhook";

/* Most callables are published in groups; see callable/groups.ts. */
export {
  adminSettings,
  adminZones,
  adminCatalog,
  adminMaintenance,
  adminApplications,
  adminContracts,
  adminImages,
  adminNotifications,
  adminTeam,
  adminDeletions,
  adminReports,
  adminOperations,
  adminOrders,
  adminCustomers,
  adminPromotions,
  adminLegal,
  adminSupport,
  storeOnboarding,
  stripeAccount,
  storeStaff,
  storeReports,
  storeOrders,
  storeSettings,
  storeProducts,
  storeGallery,
  driverOnboarding,
  driverWorkspace,
  customerProfile,
  customerCart,
  customerProducts,
  orderHelp,
  pickupCode,
  accountEmail,
  accountDeletion,
  notificationDevice,
  supportRequest,
} from "./callable/groups";
import {
  defineSecret,
} from "firebase-functions/params";
import { accountDeletionScheduler } from "./accountDeletion/accountDeletionScheduler";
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
import {
  getStoreDeliveryRoutes,
} from "./delivery/getStoreDeliveryRoutes";
export {reconcileDailyFinances} from "./callable/adminOperations";
export {getMarketplacePricing} from "./callable/marketplacePricing";
export {
  reportClientError,
} from "./callable/clientErrorReports";
export {getCustomerHomePromotions} from "./callable/homePromotions";
export {homePromotionCustomerNotifications} from "./triggers/homePromotionCustomerNotifications";
export {getCustomerFavoriteStores, saveCustomerRecentSearch} from "./callable/customerProfile";
export {
  getCurrentAccount,
} from "./callable/currentAccount";
export {getCustomerStartup} from "./callable/customerStartup";
export {getCustomerOrderMetrics, customerOrderMetricsSync} from "./callable/customerOrderMetrics";
export {getCustomerTermsStatus} from "./callable/customerLegal";
export {getPublicLegalDocument} from "./callable/legalDocuments";
export {getStoreWorkspaceEntry} from "./callable/storeWorkspace";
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
  pollClaidImageJobs,
} from "./claid/pollClaidImageJobs";
export { driverApproved };
export {processUserNotificationBatch} from "./callable/userNotifications";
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
