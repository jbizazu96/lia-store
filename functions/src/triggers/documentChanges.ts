/*
 * What happens when data changes, one function for each kind of document.
 * Kept apart in their own functions: settlements, refunds, driver approval at
 * Shipday, and deleting a product's pictures.
 */
import {documentTasks} from "../common/documentTasks";
import {orderTransactionalEmails} from "../email/transactionalEmailEvents";
import {
  adminAccountDeletionRequested,
  adminCustomerPaymentFailed,
  adminCustomerRefundClaimSubmitted,
  adminDriverApplicationSubmitted,
  adminLowStockProduct,
  adminNewCustomerCreated,
  adminPaymentTransferFailed,
  adminProductAdded,
  adminRefundRequested,
  adminRefundStatusChanged,
  adminStoreApplicationSubmitted,
} from "./adminNotifications";
import {
  driverAccountDeletionNotifications,
  driverAccountNotifications,
  driverPaymentNotifications,
  driverRefundReversalNotifications,
} from "./driverNotifications";
import {driverWorkspaceStatusSync} from "./driverWorkspaceStatusSync";
import {
  orderSupportOrderInvestigationSync,
  paymentRefundOrderInvestigationSync,
  refundClaimOrderInvestigationSync,
} from "./orderInvestigationSync";
import {orderStatusChanged} from "./orderStatusChanged";
import {orderSupportRequestCreated, orderSupportResponseNotification} from "./orderSupportNotifications";
import {platformCustomerDailyReport, platformOrderDailyReport} from "./platformDailyReports";
import {productCustomerNotifications} from "./productCustomerNotifications";
import {productPublicProfileSync, storeProductPublicVisibilitySync} from "./productPublicProfileSync";
import {
  customerRefundClaimDecisionNotification,
  customerRefundClaimPaymentNotification,
  customerRefundClaimSubmissionNotification,
} from "./refundClaimNotifications";
import {storeCustomerNotifications} from "./storeCustomerNotifications";
import {storeEarningNotifications} from "./storeEarningNotifications";
import {storeRefundPerformanceSummarySync} from "./storePerformanceSummaries";
import {storeProductCategorySummarySync} from "./storeProductCategorySummary";
import {storePublicProfileSync} from "./storePublicProfileSync";
import {storeStripeStatusNotifications} from "./storeStripeStatusNotifications";
import {storeWorkspaceStatusSync} from "./storeWorkspaceStatusSync";

export const onOrderChange = documentTasks("orders/{orderId}", {
  updated: [orderStatusChanged, adminCustomerPaymentFailed],
  written: [orderTransactionalEmails, platformOrderDailyReport],
});

export const onProductChange = documentTasks("products/{productId}", {
  created: [adminProductAdded],
  updated: [adminLowStockProduct],
  written: [productPublicProfileSync, storeProductCategorySummarySync, productCustomerNotifications],
});

export const onStoreChange = documentTasks("stores/{storeId}", {
  updated: [storeStripeStatusNotifications],
  written: [
    storePublicProfileSync,
    storeProductPublicVisibilitySync,
    storeWorkspaceStatusSync,
    storeCustomerNotifications,
    adminStoreApplicationSubmitted,
  ],
});

export const onDriverChange = documentTasks("drivers/{driverId}", {
  updated: [driverAccountNotifications],
  written: [driverWorkspaceStatusSync, adminDriverApplicationSubmitted],
});

export const onUserChange = documentTasks("users/{userId}", {
  created: [adminNewCustomerCreated, platformCustomerDailyReport],
});

export const onPaymentTransferChange = documentTasks("paymentTransfers/{transferId}", {
  written: [storeEarningNotifications, driverPaymentNotifications, adminPaymentTransferFailed],
});

export const onPaymentRefundChange = documentTasks("paymentRefunds/{refundId}", {
  created: [adminRefundRequested],
  updated: [adminRefundStatusChanged, customerRefundClaimPaymentNotification],
  written: [
    driverRefundReversalNotifications,
    paymentRefundOrderInvestigationSync,
    storeRefundPerformanceSummarySync,
  ],
});

export const onRefundClaimChange = documentTasks("refundClaims/{claimId}", {
  created: [adminCustomerRefundClaimSubmitted, customerRefundClaimSubmissionNotification],
  updated: [customerRefundClaimDecisionNotification],
  written: [refundClaimOrderInvestigationSync],
});

export const onOrderSupportChange = documentTasks("orderSupportRequests/{requestId}", {
  created: [orderSupportRequestCreated],
  updated: [orderSupportResponseNotification],
  written: [orderSupportOrderInvestigationSync],
});

export const onAccountDeletionChange = documentTasks("accountDeletionRequests/{requestId}", {
  created: [adminAccountDeletionRequested],
  updated: [driverAccountDeletionNotifications],
});
