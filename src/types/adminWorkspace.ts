/*
|--------------------------------------------------------------------------
| Admin Workspace Types
|--------------------------------------------------------------------------
*/

import type {AdminAccessProfile} from "@/types/adminAccess";
import type {StoreKind} from "@/config/storeKinds";

export interface AdminWorkspaceEntry {
  administrator: AdminAccessProfile;
}

export interface AdminWorkspaceOverview {
  reviewQueue: {
    pendingStoreApplications: number;
    pendingDriverApplications: number;
    pendingDeletionRequests: number;
    failedTransfers: number;
    failedRefunds: number;
    refundClaims: number;
    /** Not answered yet. */
    supportRequests: number;
    /** Customers who ask to order from a store farther away. */
    areaRequests: number;
  };
}

/** What only the Home page shows. */
export interface AdminHome {
  totals: {stores: number; drivers: number; customers: number; orders: number};
  /** Paid orders that are under way, by status. */
  orders: Record<"pending" | "accepted" | "preparing" | "ready_for_pickup" | "out_for_delivery", number>;
}

export interface AdminSearchResult {type: string; id: string; title: string; subtitle: string; href: string}
export interface AdminOperationsOverview {
  controls: AdminOperationalControls;
  health: {status: "healthy" | "attention"; failedJobs: number; fatalClientErrors: number; lastReconciliationAt: string | null};
  failedJobs: Array<{id: string; orderId: string; status: string; error: string | null; updatedAt: string | null; type: string; title: string; href: string}>;
  errors: Array<{id: string; area?: string; message?: string; platform?: string | null; path?: string | null; stack?: string | null; createdAt: string | null}>;
  actionQueue: Array<{type: string; label: string; count: number; href: string}>;
}
export interface AdminOperationalControls {checkoutPaused: boolean; transfersPaused: boolean; maintenanceMode: boolean; checkoutMessage: string; notificationReadRetentionDays: number; notificationAbsoluteRetentionDays: number; emailJobRetentionDays: number; resolvedSupportRetentionDays: number}
export interface AdminDailyFinanceReport {id: string; date: string; totals: {customerPayments: number; platformRevenue: number; stripeFees: number; refunds: number; storeAllocated: number; driverAllocated: number; transfersCompleted: number}; expectedTransfers: number; discrepancyAmount: number; reconciled: boolean; ledgerEventCount: number; orderCount: number; generatedAt: string | null}

export type AdminApplicationStatus =
  | "draft"
  | "pending_review"
  | "approved"
  | "rejected"
  | "suspended";

/** Who has to do what before a store or driver can start. "check", "approve" and "show" are LIA's turn. */
export type AdminApplicationStep = "unsent" | "documents" | "agreement" | "bank" | "check" | "approve" | "show" | "done";

/** What the server says is done, by the same rules as its own approval. */
export interface AdminApplicationProgress {
  step: AdminApplicationStep;
  /** Required documents LIA hasn't looked at. */
  toCheck: number;
  canApprove: boolean;
  /** Stores only. */
  canShow: boolean;
  documentsReady: boolean;
  bankReady: boolean;
}

export interface AdminApplicationListItem {
  id: string;
  name: string;
  city: string;
  state: string;
  status: AdminApplicationStatus;
  submittedAt: string | null;
  step: AdminApplicationStep;
  toCheck: number;
  /* Stores only. */
  ownerName?: string;
  storeKind?: StoreKind;
  isActive?: boolean;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  /* Drivers only. */
  vehicle?: string;
  firstToExpire?: {label: string; date: string} | null;
}

export interface AdminApplicationCounts {
  pending_review: number;
  approved: number;
  rejected: number;
}

export interface AdminReviewDocument {
  key: string;
  label: string;
  required: boolean;
  url?: string | null;
  urls?: string[];
  expirationDate?: string | null;
  review: {
    reviewStatus: "pending" | "approved" | "rejected" | "expired";
    rejectionReason: string | null;
    reviewedAt: string | null;
    reviewedBy: string | null;
  };
}

export interface AdminStoreApplicationDetail extends AdminApplicationProgress {
  id: string;
  status: AdminApplicationStatus;
  submittedAt: string | null;
  isApproved: boolean;
  isActive: boolean;
  logoUrl: string | null;
  /* Missing when the Functions predate store kinds; treat as grocery. */
  storeKind?: StoreKind;
  zoneAssignment: {homeZoneId: string | null; serviceZoneIds: string[]};
  owner: {name: string; email: string; phone: string; address: string};
  store: {name: string; email: string; phone: string; description: string; websiteUrl?: string; address: string; businessType: string; registeredName: string; ein: string; businessStructure: string; cuisineType?: string; defaultPrepTimeMinutes?: number | null; schedule: Array<{day: string; open: string; close: string; isClosed: boolean}>};
  merchantAgreement: {accepted: boolean; version: string | null; representativeName: string | null; acceptedByEmail: string | null; acceptedAt: string | null; manualSignatureRequired: boolean};
  stripe: {accountStatus: string; detailsSubmitted: boolean; transfersEnabled: boolean; payoutsEnabled: boolean; requiresAction: boolean};
  documents: AdminReviewDocument[];
  applicationReview: Record<string, unknown>;
}

export interface AdminDriverApplicationDetail extends AdminApplicationProgress {
  id: string;
  status: AdminApplicationStatus;
  submittedAt: string | null;
  isApproved: boolean;
  zoneAssignment: {homeZoneId: string | null; serviceZoneIds: string[]};
  profile: {name: string; email: string; phone: string; dateOfBirth: string; address: string};
  serviceArea: {city: string; state: string; preferredRadiusMiles: number | null; approvedRadiusMiles: number | null};
  vehicle: {deliveryMethod: string; make: string; model: string; year: number | null; color: string; licensePlate: string; registrationState: string};
  stripe: {accountStatus: string; detailsSubmitted: boolean; transfersEnabled: boolean; payoutsEnabled: boolean; requiresAction: boolean};
  documents: AdminReviewDocument[];
  applicationReview: Record<string, unknown>;
}

export type AdminAccountDeletionStatus =
  | "pending_review"
  | "more_information_required"
  | "approved"
  | "rejected"
  | "failed"
  | "completed";

export interface AdminAccountDeletionRequestDetail {
  id: string;
  ownerType: "customer" | "store" | "driver";
  owner: {
    name: string;
    email: string;
    accountStatus: string;
  };
  status: AdminAccountDeletionStatus;
  reasonCode: string;
  reasonDetails: string | null;
  requestedAt: string | null;
  scheduledDeletionAt: string | null;
  engineSupported: boolean;
  adminDecision: {
    decision: string | null;
    notes: string | null;
    decidedAt: string | null;
  };
  workflow: {
    currentStep: string;
    attemptCount: number;
    failedStep: string | null;
    lastError: string | null;
    startedAt: string | null;
    completedAt: string | null;
  };
}

export interface AdminOrderListItem {
  fulfillmentType: "delivery" | "pickup";
  fulfillmentTiming: "asap" | "scheduled";
  scheduledWindowStart: string | null;
  scheduledWindowEnd: string | null;
  fulfillmentTimezone: string | null;
  id: string; orderNumber: string; status: string; createdAt: string | null;
  storeName: string; customerName: string; totalAmount: number; currency: string;
  paymentStatus: string; driverName: string | null; shipdayStatus: string | null;
  exceptions: string[];
}

export interface AdminOrderDetail extends AdminOrderListItem {
  customer: {name: string; email: string | null; phone: string | null; address: string | null};
  store: {name: string; phone: string | null; address: string | null};
  delivery: {driverName: string | null; driverId: string | null; distanceMiles: number | null; estimatedMinutes: number | null; shipdayStatus: string | null; shipdayOrderId: string | null; lastSyncAt: string | null; cancellationReason: string | null};
  payment: {status: string; paidAt: string | null; currency: string};
  pricing: {currency: string; subtotalAmount: number; deliveryFeeAmount: number; waivedDeliveryFeeAmount?: number; serviceFeeAmount: number; taxAmount: number; tipAmount: number; totalAmount: number};
  items: Array<{name: string; quantity: number; unitPriceAmount: number; freeQuantity: number; lineTotalAmount: number}>;
  history: Array<{status: string; timestamp: string | null; note: string | null}>;
}

/* The links stop working after 10 minutes, so never store them. */
export interface AdminDeliveryProof {signatureUrl: string | null; imageUrls: string[]}

export interface AdminTopCardStore {id: string; name: string; city: string; logoUrl: string; shown: boolean; startsAt: string | null; endsAt: string | null}

export interface AdminFinanceProblems {failedPayouts: number; stuckPayouts: number; failedRefunds: number; stuckRefunds: number}
export interface AdminFinanceTotals {sentAmount: number; waitingAmount: number}
/** A payout, a completed order's money or a refund. Each list uses only some of the fields. */
export interface AdminMoneyRecord {
  id: string; orderId: string; orderNumber: string | null;
  storeName: string | null; driverName: string | null; customerName: string | null;
  currency: string; status: string; lastError: string | null; date: string | null;
  recipientType: string; attemptCount: number; scope: string; reason: string;
  amount: number; storeAmount: number; driverAmount: number;
}

export interface AdminLiaFinanceReport {
  window: {allocationCount: number; limited: boolean};
  revenue: {grossCustomerPayments: number; grossPlatformRevenue: number; refundAmount: number; platformRefundImpact: number; stripeProcessingFees: number; netPlatformRevenue: number; salesTaxCollected: number; driverTipsCollected: number; participantTransfersCompleted: number};
  stores: Array<{
    storeId: string; storeName: string; orderCount: number;
    grossCustomerPayments: number; grossProductSales: number; salesTaxCollected: number;
    storeCommission: number; storeAllocation: number; storeRefundReversals: number; netStoreAllocation: number;
    driverAllocation: number; driverTips: number; customerRefunds: number;
    liaRevenue: number; liaRefundImpact: number; stripeProcessingFees: number; netLiaRevenue: number;
  }>;
}
export interface AdminCommissionSettings { defaultStoreCommissionBasisPoints: number; defaultDriverCommissionBasisPoints: number; stores: Array<{id: string; name: string; overrideBasisPoints: number | null}>; nextCursor: string | null; }

export interface AdminStoreApplicationPolicy {
  requiredDocuments: {
    ownerPhotoId: boolean;
    logo: boolean;
    banner: boolean;
    storeFront: boolean;
    storeInside: boolean;
    /* Restaurants only. */
    foodPermit: boolean;
  };
  requireStripeAccount: boolean;
  allowWorkspaceApprovalBeforeDocumentReview: boolean;
  requireApprovedDocumentsForActivation: boolean;
}

export interface AdminDriverApplicationPolicy {
  minimumAge: number;
  maximumPreferredRadiusMiles: number;
  requiredDocuments: {
    driversLicenseFront: boolean;
    driversLicenseBack: boolean;
    vehicleInsurance: boolean;
    vehicleRegistration: boolean;
  };
  requireStripeAccount: boolean;
  requireApprovedDocumentsForApproval: boolean;
}

export interface AdminOrderDeliveryPolicy { minutesPerMile: number; defaultPreparationMinutes: number; reminderIntervalsMinutes: {pending: number; accepted: number; preparing: number}; scheduling: {pickupEnabled: boolean; deliveryEnabled: boolean; maximumDaysAhead: number; slotIntervalMinutes: number; defaultOrdersPerSlot: number}; /** Missing until the newest Functions are published. */ orderHours?: {startAfterMinutes: number; endBeforeMinutes: number}; }

export interface AdminCustomerListItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  accountStatus: "active" | "suspended";
  createdAt: string | null;
  profileImageUrl: string | null;
}

/** A customer who asks to order from a store farther away. */
export interface AdminAreaRequest {
  id: string;
  customerId: string;
  customerName: string;
  city: string;
  storeName: string | null;
  createdAt: string | null;
}

export interface AdminCustomerDetail {
  id: string;
  profile: {
    name: string;
    email: string;
    phone: string;
    profileImageUrl: string | null;
    createdAt: string | null;
    accountStatus: "active" | "suspended";
    suspensionReason: string | null;
  };
  address: string | null;
  zoneAssignment: {homeZoneId: string | null; orderZoneIds: string[]};
  orderZoneRequests: Array<{
    id: string;
    customerAddress: string;
    requestedStoreCity: string;
    storeName: string | null;
    storeHomeZoneId: string | null;
    status: string;
    decisionMessage: string | null;
    createdAt: string | null;
  }>;
  orders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    totalAmount: number;
    currency: string;
    storeName: string;
    createdAt: string | null;
  }>;
  notifications: Array<{
    id: string;
    title: string;
    body: string;
    type: string;
    read: boolean;
    createdAt: string | null;
  }>;
  deletionRequest: {
    id: string;
    status: string;
    requestedAt: string | null;
  } | null;
}

export interface AdminPlatformReport {
  periodDays: number;
  limited: boolean;
  metrics: {
    confirmedOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    deliveryOrders: number;
    pickupOrders: number;
    grossSalesAmount: number;
    newCustomers: number;
    activeStores: number;
    approvedDrivers: number;
    averageRouteMiles: number;
    orderZoneExceptions: number;
    customersWithoutZone: number;
    storesWithoutHomeZone: number;
    crossZoneDeliveries: number;
    peakSurchargeAmount: number;
  };
  daily: Array<{
    date: string;
    orders: number;
    customers: number;
    grossSalesAmount: number;
  }>;
  zones: Array<{
    pricingZoneId: string | null;
    pricingZoneName: string;
    orders: number;
    revenueAmount: number;
    averageRouteMiles: number;
    orderZoneExceptions: number;
    crossZoneDeliveries: number;
    peakSurchargeAmount: number;
  }>;
  zoneReportingLimited: boolean;
}

export interface AdminAuditLog {
  id: string;
  action: string;
  actor: {
    email: string;
    role: string;
    displayName: string;
  };
  target: {
    type: string;
    id: string;
  };
  reason: string | null;
  details: Record<string, string | number | boolean | null>;
  createdAt: string | null;
}

/*
|--------------------------------------------------------------------------
| Refund Claim Review
|--------------------------------------------------------------------------
|
| Claims are support records. Refund payment data remains private and is
| created only by the trusted admin callable after a decision is validated.
|
*/

export type AdminRequestType = "support" | "refund" | "deletion";

/** One row of the Requests page. */
export interface AdminRequestListItem {
  type: AdminRequestType;
  id: string;
  status: string;
  /** Since when it waits for LIA, or when it was asked once it is answered. */
  date: string | null;
  reason: string;
  ownerType: string;
  /** Empty when the account is gone. */
  name: string;
  message: string;
  orderNumber: string;
  handledBy: string;
  /** Only support has one. */
  number: number | null;
}

export interface AdminRefundClaimDetail {
  id: string;
  status: string;
  reason: string;
  description: string;
  createdAt: string | null;
  customer: {
    id: string;
    name: string;
    email: string | null;
  };
  order: {
    id: string;
    orderNumber: string;
    status: string;
    currency: string;
    pricing: {
      merchandiseAmount: number;
      taxAmount: number;
      deliveryFeeAmount: number;
      serviceFeeAmount: number;
      driverTipAmount: number;
      totalAmount: number;
    };
  };
  evidence: {
    imageUrl: string;
    contentType: string;
  } | null;
  decision: {
    reason: string | null;
    decidedAt: string | null;
    decidedBy: string | null;
  };
  refund: {
    id: string;
    status: string;
    amount: number;
    completedAt: string | null;
    lastError: string | null;
  } | null;
}
