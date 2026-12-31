import * as admin from "firebase-admin";

/*
 * Everything LIA publishes to Firebase. A function loads only its own file, at
 * the moment Firebase asks for it by name, so it wakes up faster and never
 * loads another function's code. When publishing, Firebase asks for all of them.
 *
 * To add a function, write it in its own file and add it below.
 */

/* First, because the other files use Firebase while they load. */
if (admin.apps.length === 0) admin.initializeApp();

/* Most callables are published in groups, each in callable/groups/<name>.ts. */
const GROUPS = [
  "adminSettings",
  "adminZones",
  "adminCatalog",
  "adminMaintenance",
  "adminApplications",
  "adminContracts",
  "adminImages",
  "adminNotifications",
  "adminTeam",
  "adminDeletions",
  "adminReports",
  "adminOperations",
  "adminOrders",
  "adminCustomers",
  "adminPromotions",
  "adminLegal",
  "adminSupport",
  "storeOnboarding",
  "stripeAccount",
  "storeStaff",
  "storeReports",
  "storeOrders",
  "storeSettings",
  "storeProducts",
  "storeGallery",
  "driverOnboarding",
  "driverWorkspace",
  "customerProfile",
  "customerCart",
  "customerProducts",
  "orderHelp",
  "pickupCode",
  "accountEmail",
  "accountDeletion",
  "notificationDevice",
  "supportRequest",
];

/* The others, by the file they are in. */
const FUNCTIONS: Record<string, string[]> = {
  "./callable/adminOperations": ["reconcileDailyFinances"],
  "./callable/clientErrorReports": ["reportClientError"],
  "./callable/currentAccount": ["getCurrentAccount"],
  "./callable/customerLegal": ["getCustomerTermsStatus"],
  "./callable/customerOrderMetrics": ["getCustomerOrderMetrics", "customerOrderMetricsSync"],
  "./callable/customerProfile": ["getCustomerFavoriteStores", "saveCustomerRecentSearch"],
  "./callable/customerStartup": ["getCustomerStartup"],
  "./callable/homePromotions": ["getCustomerHomePromotions"],
  "./callable/initializeUserProfile": ["initializeUserProfile"],
  "./callable/legalDocuments": ["getPublicLegalDocument"],
  "./callable/marketplacePricing": ["getMarketplacePricing"],
  "./callable/refreshDelivery": ["refreshDelivery"],
  "./callable/storeWorkspace": ["getStoreWorkspaceEntry"],
  "./callable/syncEmailVerification": ["syncEmailVerification"],
  "./callable/userNotifications": ["processUserNotificationBatch"],
  "./claid/pollClaidImageJobs": ["pollClaidImageJobs"],
  "./delivery/getStoreDeliveryRoutes": ["getStoreDeliveryRoutes"],
  "./email/resendEmailDelivery": ["deliverQueuedEmail", "retryQueuedEmails"],
  "./email/resendWebhook": ["resendEmailWebhook"],
  "./images/deleteProductImages": ["deleteProductImages"],
  "./images/processCustomerProfileImage": ["processCustomerProfileImage"],
  "./images/processDriverImage": ["processDriverImage"],
  "./images/processProductImage": ["processProductImage"],
  "./images/processStoreImage": ["processStoreImage"],
  "./orders/updateOrderStatus": ["updateOrderStatus"],
  "./payment/checkout/prepareCheckoutPayment": ["prepareCheckoutPayment"],
  "./payment/tax/estimateCheckoutTax": ["estimateCheckoutTax"],
  "./scheduler/dailyCleanup": ["dailyCleanup"],
  "./scheduler/hourlyReminders": ["hourlyReminders"],
  "./scheduler/processAccountDeletionRequests": ["processAccountDeletionRequests"],
  "./scheduler/processMarketplaceRefunds": ["processMarketplaceRefunds"],
  "./scheduler/processMarketplaceTransfers": ["processMarketplaceTransfers"],
  "./scheduler/reconcileMarketplaceSettlements": ["reconcileMarketplaceSettlements"],
  "./scheduler/reconcileStripeTaxRefunds": ["reconcileStripeTaxRefunds"],
  "./scheduler/remindStoreOrders": ["remindStoreOrders"],
  "./scheduler/syncShipday": ["syncShipday"],
  "./triggers/accountSupportNotifications": ["accountSupportRequestCreated"],
  "./triggers/documentChanges": ["onAccountDeletionChange", "onDriverChange", "onOrderChange", "onOrderSupportChange", "onPaymentRefundChange", "onPaymentTransferChange", "onProductChange", "onRefundClaimChange", "onStoreChange", "onUserChange"],
  "./triggers/driverApproved": ["driverApproved"],
  "./triggers/homePromotionCustomerNotifications": ["homePromotionCustomerNotifications"],
  "./triggers/marketplaceSettlementOnOrderCompleted": ["marketplaceSettlementOnOrderCompleted"],
  "./triggers/processEligibleMarketplaceRefund": ["processEligibleMarketplaceRefund"],
  "./triggers/productPublicProfileSync": ["productPublicGalleryImageSync"],
  "./triggers/storeCancelledOrderRefund": ["storeCancelledOrderRefund"],
  "./triggers/storePerformanceSummaries": ["storeSettlementPerformanceSummarySync"],
  "./webhooks/stripeConnectWebhook": ["stripeConnectWebhook"],
  "./webhooks/stripePaymentWebhook": ["stripePaymentWebhook"],
};

function publish(name: string, file: string): void {
  Object.defineProperty(exports, name, {
    enumerable: true,
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    get: () => (require(file) as Record<string, unknown>)[name],
  });
}

GROUPS.forEach((name) => publish(name, `./callable/groups/${name}`));
Object.entries(FUNCTIONS).forEach(([file, names]) => names.forEach((name) => publish(name, file)));
