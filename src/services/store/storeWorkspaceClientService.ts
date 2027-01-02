/*
|--------------------------------------------------------------------------
| Store Workspace Client Service
|--------------------------------------------------------------------------
|
| Store pages use callable Functions for private workspace data. This keeps
| Admin SDK access out of Vercel and prevents UI code from writing Firestore
| store documents directly.
|
*/

import type {StoreKind} from "@/config/storeKinds";
import {httpsCallable} from "@/lib/serverFunctions";

import {
  functions,
} from "@/lib/firebase";
import {
  invalidateCached,
  loadCached,
  writeCached,
} from "@/services/cache/clientDataCache";
import {lastStoreData, loadStoreData} from "@/services/store/storeData";
import type {StoreContractWorkspace} from "@/types/storeContract";
import type {DashboardData} from "@/types/dashboard";

export interface StoreWorkspaceStore {
  id: string;
  name: string;
  email: string;
  phone: string;
  description: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  /* Missing until the newest Functions are published. */
  websiteUrl?: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
  placeId: string;
  logoUrl: string;
  bannerUrl: string;
  logoImageStatus: "" | "processing" | "ready" | "failed";
  bannerImageStatus: "" | "processing" | "ready" | "failed";
  logoImageId: string;
  bannerImageId: string;
  category: string;
  rating: number;
  isOpen: boolean;
  schedule: Array<{
    day: string;
    open: string;
    close: string;
    isClosed: boolean;
  }>;
  isApproved: boolean;
  isActive: boolean;
  pickupEnabled: boolean;
  pickupPreparationMinutes: number;
  pickupInstructions: string;
  scheduledPickupEnabled: boolean;
  scheduledDeliveryEnabled: boolean;
  scheduledOrdersPerSlot: number;
  fulfillmentTimezone: string;
  /* Server-decided; missing means grocery. */
  storeKind?: StoreKind;
  cuisineType?: string;
  defaultPrepTimeMinutes?: number | null;
  foodPermitUrl?: string;
  businessType: string;
  registeredName: string;
  ein: string;
  businessStructure: string;
  storeFrontUrl: string;
  storeInsideUrl: string;
  orderNotifications: boolean;
  paymentNotifications: boolean;
  productStockNotifications: boolean;
  emailNotifications: boolean;
  pushNotifications: boolean;
  stripeAccountId?: string;
  stripeAccountStatus?: import("@/types/stripeConnect").StripeOnboardingStatus;
  stripeChargesEnabled?: boolean;
  stripeTransfersEnabled?: boolean;
  stripePayoutsEnabled?: boolean;
  stripeDetailsSubmitted?: boolean;
  stripeRequiresAction?: boolean;
  stripeIsReady?: boolean;
}

export interface StoreWorkspaceUser {
  displayName: string;
  email: string;
  phone: string;
  language: string;
}

export interface StoreSettingsAuditEntry {
  id: string;
  action: string;
  changedFields: string[];
  createdAt: string | null;
}

export interface StoreWorkspacePayout {
  id: string;
  orderId: string;
  orderNumber: string | null;
  amount: number;
  originalTransferAmount: number;
  refundedAmount: number;
  netAmount: number;
  merchandiseSubtotal: number;
  salesTax: number;
  grossStoreOrderAmount: number;
  liaCommission: number;
  status: "pending" | "completed" | "failed";
  date: string;
  createdAt: string;
  completedAt: string;
  method: string;
}

export interface StoreEarnings {
  totalEarnings: number;
  grossStoreEarnings: number;
  storeCommission: number;
  refundDeductions: number;
  grossMerchandiseSales: number;
  salesTax: number;
  availableBalance: number | null;
  stripePendingBalance: number | null;
  pendingBalance: number;
  weeklyEarnings: number; monthlyEarnings: number;
  timeZone: string;
  stripe: {
    accountId: string | null;
    status: string;
    isReady: boolean;
    payoutsEnabled: boolean;
    requiresAction: boolean;
  };
  stripeProcessingFeesPaidBy: "lia_platform";
  payouts: StoreWorkspacePayout[];
}

export type StoreAnalyticsPeriod = "week" | "month" | "year";

/** Missing from servers that still compare with the whole earlier period. */
export type GrowthBasis = "same_point";

export interface StoreAnalytics {
  period: StoreAnalyticsPeriod;
  timeZone: string;
  periodStart: string;
  periodEnd: string;
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  openOrders: number;
  grossMerchandiseSales: number;
  refundedMerchandise: number;
  netMerchandiseSales: number;
  salesTax: number;
  refundedSalesTax: number;
  netSalesTax: number;
  storeCommission: number;
  grossStoreEarnings: number;
  storeRefundImpact: number;
  netStoreEarnings: number;
  completedPayouts: number;
  customerRefundTotal: number;
  refundCount: number;
  averageOrderValue: number;
  totalCustomers: number;
  averageRating: number;
  peakHours: number[];
  orderSeries: Array<{label: string; value: number}>;
  /** Null when the earlier period had nothing to compare with. */
  orderGrowth: number | null;
  revenueGrowth: number | null;
  growthBasis?: GrowthBasis;
  topProducts: Array<{name: string; sales: number}>;
}

interface SettingsResponse {
  store: StoreWorkspaceStore;
  user: StoreWorkspaceUser;
}

export interface StoreWorkspaceEntry {
  hasStore: boolean;
  store: (Pick<StoreWorkspaceStore, "id" | "name" | "logoUrl" | "isApproved" | "isActive"> & {
    onboardingCompleted: boolean;
    onboardingStep: string;
    status: "draft" | "pending_review" | "approved" | "rejected" | "suspended";
    rejectionReason: string | null;
    suspensionReason: string | null;
    approvalRevoked: boolean;
    /* Missing until the Functions with store kinds are deployed; means grocery. */
    storeKind?: StoreKind;
  }) | null;
  pendingOrderCount: number;
  access: {
    uid: string;
    storeId: string;
    ownerId: string;
    role: "owner" | "staff";
    permissions: Partial<Record<"orders" | "products", "read" | "write">>;
  };
}

async function call<T>(
  name: string,
  data?: unknown
): Promise<T> {
  const callable = httpsCallable<unknown, T>(
    functions,
    name
  );
  const result = await callable(data);
  return result.data;
}

interface StoreOrdersOptions {
  pageSize?: number;
  cursor?: string;
  status?: string;
  search?: string;
  from?: string;
  to?: string;
}

interface StoreOrdersResponse {
  orders: Array<Record<string, unknown> & { id: string }>;
  stats: {
    total: number;
    pending: number;
    accepted: number;
    preparing: number;
    readyForPickup: number;
    outForDelivery: number;
    completed: number;
    cancelled: number;
  };
  nextCursor: string | null;
}

interface StorePayoutsResponse {
  payouts: StoreWorkspacePayout[];
  nextCursor: string | null;
}

const ordersKey = (options: StoreOrdersOptions) => `orders:${JSON.stringify(options)}`;

/**
 * What a page showed last, to open at once. Then load it again: the functions
 * below use an answer that is on its way, or a few seconds old, unless `fresh`.
 */
export const lastStorePage = {
  dashboard: () => lastStoreData<DashboardData>("dashboard"),
  earnings: () => lastStoreData<{earnings: StoreEarnings}>("earnings"),
  analytics: (period: StoreAnalyticsPeriod) => lastStoreData<StoreAnalytics>(`analytics:${period}`),
  orders: (options: StoreOrdersOptions) => lastStoreData<StoreOrdersResponse>(ordersKey(options)),
  payouts: (pageSize: number) => lastStoreData<StorePayoutsResponse>(`payouts:${pageSize}:`),
  contracts: () => lastStoreData<StoreContractWorkspace>("contracts"),
  settingsAudit: () => lastStoreData<{entries: StoreSettingsAuditEntry[]}>("settings-audit"),
  order: (orderId: string) => lastStoreData<{order: Record<string, unknown> & {id: string}}>(`order:${orderId}`),
};

export const storeWorkspaceClientService = {
  reopenRejectedApplication: () => call<{success: boolean; onboardingStep: string}>(
    "reopenRejectedStoreApplication",
  ),
  getEntry: (fresh = false) => loadStoreData("entry", () => call<StoreWorkspaceEntry>("getStoreWorkspaceEntry"), fresh),

  getFinancials: (fresh = false) => loadStoreData("earnings", () => call<{earnings: StoreEarnings}>("getStoreWorkspaceFinancials"), fresh),

  getAnalytics: (period: StoreAnalyticsPeriod, fresh = false) =>
    loadStoreData(`analytics:${period}`, () => call<StoreAnalytics>("getStoreWorkspaceAnalytics", {period}), fresh),

  getPayouts: (pageSize = 25, cursor = "") => loadStoreData(`payouts:${pageSize}:${cursor}`, () => call<StorePayoutsResponse>(
    "getStoreWorkspacePayouts",
    {pageSize, ...(cursor ? {cursor} : {})},
  )),

  getOrders: (options: StoreOrdersOptions = {}, fresh = false) =>
    loadStoreData(ordersKey(options), () => call<StoreOrdersResponse>("getStoreWorkspaceOrders", options), fresh),

  getOrder: (orderId: string, fresh = false) => loadStoreData(`order:${orderId}`, () => call<{
    order: Record<string, unknown> & { id: string };
  }>("getStoreWorkspaceOrder", { orderId }), fresh),

  getDashboard: (fresh = false) => loadStoreData("dashboard", () => call<DashboardData>("getStoreWorkspaceDashboard"), fresh),

  getSettings: async (forceRefresh = false) => {
    if (forceRefresh) {
      return writeCached(
        "store-workspace-settings",
        await call<SettingsResponse>(
          "getStoreWorkspaceSettings"
        ),
        { ttlMs: 30_000 },
      );
    }

    return loadCached(
    "store-workspace-settings",
    () => call<SettingsResponse>(
      "getStoreWorkspaceSettings"
    ),
    { ttlMs: 30_000 },
    );
  },

  saveSettings: (
    store: Partial<StoreWorkspaceStore>,
    user: Partial<StoreWorkspaceUser>,
    section: "profile" | "business" | "fulfillment" | "notifications",
  ) => call<SettingsResponse>(
    "saveStoreWorkspaceSettings",
    {store, user, section}
  ).then((workspace) => writeCached("store-workspace-settings", workspace, { ttlMs: 30_000 })),

  saveSchedule: (
    schedule: StoreWorkspaceStore["schedule"]
  ) => call<{
    schedule: StoreWorkspaceStore["schedule"];
  }>(
    "saveStoreWorkspaceSchedule",
    { schedule }
  ).then((response) => {
    invalidateCached("store-workspace-settings");
    return response;
  }),

  getSettingsAudit: () => loadStoreData("settings-audit", () => call<{entries: StoreSettingsAuditEntry[]}>("getStoreSettingsAudit")),

  getContracts: () => loadStoreData("contracts", () => call<StoreContractWorkspace>("getStoreOwnerContracts")),

  getContractPreview: (contractId: string) => call<{url: string; expiresAt: string}>(
    "getStoreOwnerContractPreview",
    {contractId},
  ),
};
