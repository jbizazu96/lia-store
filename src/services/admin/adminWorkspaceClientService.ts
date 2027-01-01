/*
|--------------------------------------------------------------------------
| Admin Workspace Client Service
|--------------------------------------------------------------------------
|
| Admin pages call protected Firebase Functions. The browser does not read
| private store, driver, payment, or administrative Firestore collections.
|
*/

import type {StoreKind} from "@/config/storeKinds";
import {httpsCallable} from "@/lib/serverFunctions";
import {ref, uploadBytesResumable} from "firebase/storage";
import {
  auth, functions, storage,
} from "@/lib/firebase";
import {adminRead} from "@/services/admin/adminRead";
import type {
  AdminApplicationListItem,
  AdminApplicationCounts,
  AdminApplicationStatus,
  AdminDeliveryProof,
  AdminTopCardStore,
  AdminOrderDetail,
  AdminOrderListItem,
  AdminFinanceProblems,
  AdminFinanceTotals,
  AdminMoneyRecord,
  AdminLiaFinanceReport,
  AdminCommissionSettings,
  AdminAccountDeletionRequestCounts,
  AdminAccountDeletionRequestDetail,
  AdminAccountDeletionRequestListItem,
  AdminAccountDeletionStatus,
  AdminDriverApplicationDetail,
  AdminStoreApplicationDetail,
  AdminWorkspaceEntry,
  AdminWorkspaceOverview,
  AdminHome,
  AdminStoreApplicationPolicy,
  AdminDriverApplicationPolicy,
  AdminOrderDeliveryPolicy,
  AdminCustomerDetail,
  AdminCustomerListItem,
  AdminPlatformReport,
  AdminAuditLog,
  AdminRefundClaimDetail,
  AdminRefundClaimListItem,
  AdminOperationsOverview,
  AdminSearchResult,
  AdminOperationalControls,
  AdminDailyFinanceReport,
} from "@/types/adminWorkspace";
import type {HomePromotion, HomePromotionLayout, HomeTopCardLayout, TopCardDates} from "@/types/homePromotion";
import type {StoreContractWorkspace} from "@/types/storeContract";
import type {
  DeliveryZone,
  DeliveryZoneDraft,
} from "@/types/deliveryZone";
import type {
  ProductTaxClassification,
  ProductTaxClassificationDraft,
} from "@/types/productTaxClassification";

interface AdminApplicationsPage {
  applications: AdminApplicationListItem[];
  counts: AdminApplicationCounts;
  nextCursor: string | null;
}

export class AdminWorkspaceClientError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "AdminWorkspaceClientError";
  }
}

async function call<T>(name: string, data?: unknown): Promise<T> {
  try {
    const result = await httpsCallable<unknown, T>(
      functions,
      name
    )(data);

    return result.data;
  } catch (error) {
    const functionError = error as {
      code?: unknown;
      message?: unknown;
    };

    throw new AdminWorkspaceClientError(
      typeof functionError.message === "string"
        ? functionError.message
        : "The admin request could not be completed.",
      functionError.code === "functions/unauthenticated" ||
        functionError.code === "functions/permission-denied"
        ? 403
        : 500
    );
  }
}

async function imageBase64(
  file: File,
): Promise<string> {
  const bytes = new Uint8Array(
    await file.arrayBuffer(),
  );
  const chunkSize = 0x8000;
  let binary = "";

  for (
    let index = 0;
    index < bytes.length;
    index += chunkSize
  ) {
    binary += String.fromCharCode(
      ...bytes.subarray(
        index,
        index + chunkSize,
      ),
    );
  }

  return window.btoa(binary);
}

export const adminWorkspaceClientService = {
  uploadStoreBrandingImage: async (
    input: {
      storeId: string;
      field: "logo" | "banner";
      file: File;
    },
  ) => {
    const {
      storeId,
      field,
      file,
    } = input;

    if (
      !file.type.match(
        /^image\/(jpeg|png|webp|avif)$/,
      )
    ) {
      throw new Error(
        "Choose a JPG, PNG, WebP, or AVIF image.",
      );
    }

    if (
      file.size <= 0 ||
      file.size > 5 * 1024 * 1024
    ) {
      throw new Error(
        "Store branding images must be between 1 byte and 5 MB.",
      );
    }

    const extension = file.name
      .split(".")
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "";

    return call<{
      accepted: boolean;
      originalPath: string;
    }>(
      "uploadAdminStoreBrandingImage",
      {
        storeId,
        field,
        extension,
        contentType: file.type,
        base64: await imageBase64(file),
      },
    );
  },

  getEntry: adminRead<[], AdminWorkspaceEntry>(call, "getAdminWorkspaceEntry"),
  getOverview: adminRead<[], AdminWorkspaceOverview>(call, "getAdminWorkspaceOverview", () => ({part: "queue"})),
  getHome: adminRead<[], AdminHome>(call, "getAdminWorkspaceOverview", () => ({part: "home"})),

  getStoreApplications: adminRead<[status?: AdminApplicationStatus, cursor?: string, storeKind?: StoreKind, search?: string], AdminApplicationsPage>(
    call, "getAdminStoreApplications",
    (status = "pending_review", cursor, storeKind, search) => ({status, ...(cursor ? {cursor} : {}), ...(storeKind ? {storeKind} : {}), ...(search ? {search} : {})}),
  ),

  getDriverApplications: adminRead<[status?: AdminApplicationStatus, cursor?: string, search?: string], AdminApplicationsPage>(
    call, "getAdminDriverApplications",
    (status = "pending_review", cursor, search) => ({status, ...(cursor ? {cursor} : {}), ...(search ? {search} : {})}),
  ),

  getStoreApplication: adminRead<[storeId: string], AdminStoreApplicationDetail>(call, "getAdminStoreApplication", (storeId) => ({storeId})),

  getStoreContracts: adminRead<[storeId: string], StoreContractWorkspace>(call, "getAdminStoreContracts", (storeId) => ({storeId})),

  uploadStoreContract: async (
    storeId: string,
    file: File,
    onProgress?: (percentage: number) => void,
  ) => {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      throw new Error("Choose a PDF contract.");
    }
    if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
      throw new Error("Each PDF must be 10 MB or smaller.");
    }
    const upload = await call<{contractId: string; storagePath: string}>(
      "prepareAdminStoreContractUpload",
      {storeId, fileName: file.name, sizeBytes: file.size},
    );
    /* The server has just added this contract to the administrator's token. */
    await auth.currentUser?.getIdToken(true);
    await new Promise<void>((resolve, reject) => {
      const task = uploadBytesResumable(ref(storage, upload.storagePath), file, {
        contentType: "application/pdf",
        cacheControl: "private,no-store,max-age=0",
        customMetadata: {
          storeId,
          contractId: upload.contractId,
          processingType: "store-contract-original",
        },
      });
      task.on("state_changed", (snapshot) => {
        onProgress?.(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
      }, reject, () => resolve());
    });
    await call<{success: boolean}>("finalizeAdminStoreContractUpload", {storeId, contractId: upload.contractId});
  },

  getStoreContractPreview: (storeId: string, contractId: string) =>
    call<{url: string; expiresAt: string}>("getAdminStoreContractPreview", {storeId, contractId}),

  deleteStoreContract: (storeId: string, contractId: string) =>
    call<{success: boolean}>("deleteAdminStoreContract", {storeId, contractId}),

  getDriverApplication: adminRead<[driverId: string], AdminDriverApplicationDetail>(call, "getAdminDriverApplication", (driverId) => ({driverId})),

  decideDocument: (input: {
    type: "store" | "driver";
    applicationId: string;
    documentKey: string;
    decision: "approved" | "rejected";
    reason?: string;
  }) => call<{success: boolean}>("decideAdminApplicationDocument", input),

  decideApplication: (input: {
    type: "store" | "driver";
    applicationId: string;
    decision: "approved" | "rejected";
    reason?: string;
  }) => call<{success: boolean}>("decideAdminApplication", input),

  setStoreApproval: (storeId: string, isApproved: boolean) =>
    call<{success: boolean}>("setAdminStoreApproval", {storeId, isApproved}),

  setStoreKind: (storeId: string, storeKind: StoreKind, reason: string) =>
    call<{success: boolean; storeKind: StoreKind}>("setAdminStoreKind", {storeId, storeKind, reason}),

  setDriverApproval: (driverId: string, isApproved: boolean) =>
    call<{success: boolean}>("setAdminDriverApproval", {driverId, isApproved}),

  activateStore: (storeId: string, isActive: boolean) =>
    call<{success: boolean}>("activateAdminStore", {storeId, isActive}),

  setStoreSuspension: (
    storeId: string,
    isSuspended: boolean,
    reason?: string,
  ) => call<{success: boolean}>("setAdminStoreSuspension", {
    storeId,
    isSuspended,
    ...(reason ? {reason} : {}),
  }),

  setDriverSuspension: (
    driverId: string,
    isSuspended: boolean,
    reason?: string,
  ) => call<{success: boolean}>("setAdminDriverSuspension", {
    driverId,
    isSuspended,
    ...(reason ? {reason} : {}),
  }),

  setDriverApprovedRadius: (
    driverId: string,
    approvedRadiusMiles: number,
  ) => call<{success: boolean}>("setAdminDriverApprovedRadius", {
    driverId,
    approvedRadiusMiles,
  }),

  getAccountDeletionRequests: adminRead<[status?: AdminAccountDeletionStatus, cursor?: string], {
    requests: AdminAccountDeletionRequestListItem[];
    counts: AdminAccountDeletionRequestCounts;
    nextCursor: string | null;
  }>(call, "getAdminAccountDeletionRequests", (status = "pending_review", cursor) => ({status, ...(cursor ? {cursor} : {})})),

  getAccountDeletionRequest: adminRead<[requestId: string], AdminAccountDeletionRequestDetail>(
    call, "getAdminAccountDeletionRequest", (requestId) => ({requestId}),
  ),

  decideAccountDeletionRequest: (input: {
    requestId: string;
    decision: "approved" | "rejected" | "more_information_required";
    notes?: string;
    scheduledDeletionDate?: string;
  }) => call<{
    success: boolean;
    scheduledDeletionAt: string | null;
  }>("decideAdminAccountDeletionRequest", input),

  retryAccountDeletionRequest: (requestId: string) =>
    call<{success: boolean}>("retryAdminAccountDeletionRequest", {requestId}),

  reinstateAccountDeletionRequest: (requestId: string) =>
    call<{success: boolean}>("reinstateAdminAccountDeletionRequest", {requestId}),

  getOrders: adminRead<[input: {search?: string; searchBy?: string; status?: string; exception?: string; cursor?: string}], {orders: AdminOrderListItem[]; nextCursor: string | null}>(
    call, "getAdminOrders", (input) => input,
  ),

  getOrder: adminRead<[orderId: string], AdminOrderDetail>(call, "getAdminOrder", (orderId) => ({orderId})),

  /* When LIA has no proof yet, the server asks Shipday for it once more. */
  getDeliveryProof: async (orderId: string) => {
    const load = async () => (await call<{proof: AdminDeliveryProof | null}>("getAdminDeliveryProof", {orderId})).proof;
    const proof = await load();
    if (proof) return proof;
    await call("refreshDelivery", {orderId});
    return load();
  },

  getFinanceProblems: adminRead<[], {problems: AdminFinanceProblems}>(call, "getAdminFinanceOverview"),
  getFinanceTotals: async () => (await call<{totals: AdminFinanceTotals}>("getAdminFinanceOverview", {totals: true})).totals,
  getMoneyRecords: adminRead<[input: {view: string; search?: string; searchBy?: string; status?: string; cursor?: string}], {records: AdminMoneyRecord[]; nextCursor: string | null}>(
    call, "getAdminMoneyRecords", (input) => input,
  ),

  /** Zero days means since the first order. */
  getLiaFinanceReport: adminRead<[days: number], AdminLiaFinanceReport>(call, "getAdminLiaFinanceReport", (days) => ({days})),
  getOperationsOverview: adminRead<[], AdminOperationsOverview>(call, "getAdminOperationsOverview"),
  searchWorkspace: (query: string) => call<{results: AdminSearchResult[]}>("searchAdminWorkspace", {query}),
  retryFailedJob: (type: string, id: string, reason: string) => call<{success: boolean}>("retryAdminFailedJob", {type, id, reason}),
  getDailyFinanceReports: adminRead<[], {reports: AdminDailyFinanceReport[]}>(call, "getAdminDailyFinanceReports"),
  runDailyFinancialReconciliation: (date: string) => call<{report: AdminDailyFinanceReport}>("runAdminDailyFinancialReconciliation", {date}),
  getOperationalControls: () => call<{controls: AdminOperationalControls}>("getAdminOperationalControls"),
  saveOperationalControls: (controls: AdminOperationalControls) => call<{success: boolean; controls: AdminOperationalControls}>("saveAdminOperationalControls", {controls}),
  getCommissionSettings: (cursor?: string) => call<AdminCommissionSettings>("getAdminCommissionSettings", cursor ? {cursor} : undefined),
  getMarketplacePricingPolicy: () => call<{policy: Record<string, number | boolean> | null}>("getAdminMarketplacePricingPolicy"),
  saveDefaultStoreCommission: (basisPoints: number) => call<{success: boolean}>("saveAdminDefaultStoreCommission", {basisPoints}),
  saveDefaultDriverCommission: (basisPoints: number) => call<{success: boolean}>("saveAdminDefaultDriverCommission", {basisPoints}),
  saveMarketplacePricingPolicy: (policy: Record<string, number | boolean>) => call<{success: boolean}>("saveAdminMarketplacePricingPolicy", {policy}),
  saveStoreCommissionOverride: (storeId: string, basisPoints: number | null) => call<{success: boolean}>("saveAdminStoreCommissionOverride", {storeId, basisPoints}),
  getStoreApplicationPolicy: () => call<{policy: AdminStoreApplicationPolicy}>("getAdminStoreApplicationPolicy"),
  saveStoreApplicationPolicy: (policy: AdminStoreApplicationPolicy) => call<{success: boolean}>("saveAdminStoreApplicationPolicy", {policy}),
  getDriverApplicationPolicy: () => call<{policy: AdminDriverApplicationPolicy}>("getAdminDriverApplicationPolicy"),
  saveDriverApplicationPolicy: (policy: AdminDriverApplicationPolicy) => call<{success: boolean}>("saveAdminDriverApplicationPolicy", {policy}),
  getOrderDeliveryPolicy: () => call<{policy: AdminOrderDeliveryPolicy}>("getAdminOrderDeliveryPolicy"),
  saveOrderDeliveryPolicy: (policy: AdminOrderDeliveryPolicy) => call<{success: boolean}>("saveAdminOrderDeliveryPolicy", {policy}),
  getCustomers: adminRead<[input?: {search?: string; status?: "all" | "active" | "suspended"; cursor?: string}], {customers: AdminCustomerListItem[]; nextCursor: string | null}>(
    call, "getAdminCustomers", (input) => input,
  ),
  getCustomer: adminRead<[customerId: string], AdminCustomerDetail>(call, "getAdminCustomer", (customerId) => ({customerId})),
  setCustomerSuspension: (customerId: string, isSuspended: boolean, reason?: string) => call<{success: boolean}>("setAdminCustomerSuspension", {customerId, isSuspended, ...(reason ? {reason} : {})}),
  decideOrderZoneRequest: (input: {requestId: string; decision: "approved" | "rejected"; message: string; zoneId?: string}) => call<{success: boolean}>("decideAdminOrderZoneRequest", input),
  getPlatformReport: adminRead<[periodDays: number], AdminPlatformReport>(call, "getAdminPlatformReport", (periodDays) => ({periodDays})),
  backfillPlatformReports: (input?: {orderCursor?: string; customerCursor?: string; ordersDone?: boolean; customersDone?: boolean}) => call<{success: boolean; ordersScanned: number; customersScanned: number; limited: boolean; nextOrderCursor: string | null; nextCustomerCursor: string | null}>("backfillAdminPlatformDailyReports", input),
  reindexCatalogSearch: (afterStoreId?: string) => call<{
    success: boolean;
    storesProcessed: number;
    nextAfterStoreId: string | null;
  }>("reindexAdminCatalogSearch", afterStoreId ? {afterStoreId} : undefined),
  getAuditLogs: adminRead<[search?: string, cursor?: string], {logs: AdminAuditLog[]; nextCursor: string | null}>(call, "getAdminAuditLogs", (search = "", cursor) => ({search, ...(cursor ? {cursor} : {})})),
  getHomeTopCard: () => call<{stores: AdminTopCardStore[]; layout: HomeTopCardLayout}>("getAdminHomeTopCard"),
  /* Only what changed. By store id: whether it shows, and its dates. */
  saveHomeTopCard: (input: {changes: Record<string, boolean>; dates: Record<string, TopCardDates>; layout?: HomeTopCardLayout}) => call<{success: boolean}>("saveAdminHomeTopCard", input),
  getHomePromotions: () => call<{promotions: HomePromotion[]; layout?: HomePromotionLayout}>("getAdminHomePromotions"),
  saveHomePromotionLayout: (layout: HomePromotionLayout) => call<{success: boolean}>("saveAdminHomePromotionLayout", layout),
  getProductCategories: adminRead<[], {categories: Array<{id: string; name: string; iconUrl: string; freshnessEligible: boolean; storeKinds?: StoreKind[]; defaultTaxCategoryId: string | null; allowedTaxCategoryIds: string[]}>}>(call, "getAdminProductCategories"),
  getProductCatalogPolicy: () => call<{lowStockThreshold: number; inventoryEmailsPerDay: number}>("getAdminProductCatalogPolicy"),
  saveProductCatalogPolicy: (policy: {lowStockThreshold: number; inventoryEmailsPerDay: number}) => call<{success: boolean; productsUpdated: number}>("saveAdminProductCatalogPolicy", policy),
  createProductCategory: (category: {name: string; freshnessEligible: boolean; storeKinds: StoreKind[]; defaultTaxCategoryId: string | null; allowedTaxCategoryIds: string[]}) => call<{id: string}>("createAdminProductCategory", category),
  updateProductCategory: (id: string, category: {name: string; freshnessEligible: boolean; storeKinds: StoreKind[]; defaultTaxCategoryId: string | null; allowedTaxCategoryIds: string[]}) => call<{success: boolean}>("updateAdminProductCategory", {id, ...category}),
  uploadProductCategoryIcon: async (id: string, file: File) => {
    if (!file.type.match(/^image\/(jpeg|png|webp|avif)$/)) {
      throw new Error("Choose a JPG, PNG, WebP, or AVIF image.");
    }
    if (file.size <= 0 || file.size > 3 * 1024 * 1024) {
      throw new Error("Category images must be no larger than 3 MB.");
    }
    return call<{success: boolean; iconUrl: string}>("uploadAdminProductCategoryIcon", {
      id,
      contentType: file.type,
      base64: await imageBase64(file),
    });
  },
  importProductCategories: () => call<{success: boolean; created: number; productsScanned: number}>("importAdminProductCategories"),
  getProductSizeUnits: () => call<{units: Array<{id: string; label: string}>}>("getAdminProductSizeUnits"),
  createProductSizeUnit: (unit: {id: string; label: string}) => call<{id: string}>("createAdminProductSizeUnit", unit),
  updateProductSizeUnit: (id: string, nextId: string, label: string) => call<{success: boolean}>("updateAdminProductSizeUnit", {id, nextId, label}),
  deleteProductSizeUnit: (id: string) => call<{success: boolean}>("deleteAdminProductSizeUnit", {id}),
  importProductSizeUnits: () => call<{success: boolean; created: number; productsScanned: number}>("importAdminProductSizeUnits"),
  getProductTaxClassifications: adminRead<[], {classifications: ProductTaxClassification[]}>(call, "getAdminProductTaxClassifications"),
  createProductTaxClassification: (classification: ProductTaxClassificationDraft) =>
    call<{id: string}>("createAdminProductTaxClassification", classification),
  updateProductTaxClassification: (
    id: string,
    classification: Omit<ProductTaxClassificationDraft, "id">,
  ) => call<{success: boolean}>(
    "updateAdminProductTaxClassification",
    {id, ...classification},
  ),
  deleteProductTaxClassification: (id: string) =>
    call<{success: boolean}>("deleteAdminProductTaxClassification", {id}),
  backfillProductTaxClassifications: (cursor?: string) => call<{
    success: boolean;
    scanned: number;
    classified: number;
    deactivated: number;
    reactivated: number;
    unchanged: number;
    nextCursor: string | null;
  }>("backfillAdminProductTaxClassifications", cursor ? {cursor} : undefined),
  saveHomePromotion: (id: string | null, promotion: Omit<HomePromotion, "id">) => call<{id: string}>("saveAdminHomePromotion", {id, promotion}),
  deleteHomePromotion: (id: string) => call<{success: boolean}>("deleteAdminHomePromotion", {id}),
  getDeliveryZones: adminRead<[], {zones: DeliveryZone[]}>(call, "getAdminDeliveryZones"),
  createDeliveryZone: (zone: DeliveryZoneDraft) =>
    call<{id: string}>("createAdminDeliveryZone", {zone}),
  updateDeliveryZone: (id: string, zone: DeliveryZoneDraft) =>
    call<{success: boolean}>("updateAdminDeliveryZone", {id, zone}),
  addDeliveryZoneCity: (zoneId: string, cityName: string, stateCode: string) =>
    call<{success: boolean}>("addAdminDeliveryZoneCity", {zoneId, cityName, stateCode}),
  removeDeliveryZoneCity: (zoneId: string, cityKey: string) =>
    call<{success: boolean}>("removeAdminDeliveryZoneCity", {zoneId, cityKey}),
  deleteDeliveryZone: (id: string) =>
    call<{success: boolean}>("deleteAdminDeliveryZone", {id}),
  backfillDeliveryZoneAssignments: () => call<{
    success: boolean;
    customers: {scanned: number; matched: number; defaultPricing: number; skippedAdmin: number; missingAddress: number};
    stores: {scanned: number; matched: number; defaultPricing: number; skippedAdmin: number; missingAddress: number};
    drivers: {scanned: number; matched: number; defaultPricing: number; skippedAdmin: number; missingAddress: number};
  }>("backfillAdminDeliveryZoneAssignments"),
  getDeliveryZonePricing: (zoneId: string) => call<{
    zone: {id: string; name: string; primaryStateCode: string; maximumRouteMiles: number};
    policy: Record<string, number>;
    inherited: boolean;
  }>("getAdminDeliveryZonePricing", {zoneId}),
  saveDeliveryZonePricing: (zoneId: string, policy: Record<string, number | boolean>) =>
    call<{success: boolean}>("saveAdminDeliveryZonePricing", {zoneId, policy}),
  resetDeliveryZonePricing: (zoneId: string) =>
    call<{success: boolean}>("resetAdminDeliveryZonePricing", {zoneId}),
  setAccountZoneAssignment: (input: {
    accountType: "customer" | "store" | "driver";
    accountId: string;
    homeZoneId: string | null;
    serviceZoneIds?: string[];
    orderZoneIds?: string[];
  }) => call<{success: boolean}>("setAdminAccountZoneAssignment", input),
  getRefundClaims: adminRead<[status?: string, cursor?: string], {
    claims: AdminRefundClaimListItem[];
    counts: {pending_review: number; approved: number; rejected: number};
    nextCursor: string | null;
  }>(call, "getAdminRefundClaims", (status = "pending_review", cursor) => ({status, ...(cursor ? {cursor} : {})})),
  getRefundClaim: adminRead<[claimId: string], AdminRefundClaimDetail>(call, "getAdminRefundClaim", (claimId) => ({claimId})),
  decideRefundClaim: (input: {
    claimId: string;
    decision: "approved" | "rejected";
    scope: "full" | "partial";
    amounts?: {
      merchandiseAmount?: number;
      taxAmount?: number;
      deliveryFeeAmount?: number;
      serviceFeeAmount?: number;
      driverTipAmount?: number;
    };
    note?: string;
  }) => call<{success: boolean; refundId: string | null}>(
    "decideAdminRefundClaim",
    input,
  ),
};
