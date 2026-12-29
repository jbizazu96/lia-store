/*
|--------------------------------------------------------------------------
| Admin Financial Operations
|--------------------------------------------------------------------------
|
| Finance records are read only here. Stripe identifiers, idempotency keys,
| and connected-account IDs remain server-only; this page is for operational
| review before audited financial controls are introduced.
|
*/

import * as admin from "firebase-admin";
import {AggregateField, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {requireAdminPermission} from "../admin/adminAuthorizationService";
import {ADMIN_PAGE_SIZE, cursorDocument, listRows, orderSearch, searchedOrders} from "../admin/adminLists";

if (admin.apps.length === 0) admin.initializeApp();
const db = getFirestore("default");
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const number = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : 0;
const record = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
function date(value: unknown): string | null {
  if (value && typeof value === "object" && "toDate" in value && typeof (value as {toDate?: unknown}).toDate === "function") {
    const result = (value as {toDate: () => Date}).toDate();
    return result instanceof Date ? result.toISOString() : null;
  }
  return typeof value === "string" ? value : null;
}

type Snapshot = FirebaseFirestore.QueryDocumentSnapshot;
const UNSENT = ["pending", "eligible", "processing"];
const DAY_MS = 24 * 60 * 60 * 1000;
/* LIA sends money every few minutes, so something unsent and unchanged for a day is stuck. Payment dates are saved as text. */
const stuckBefore = () => new Date(Date.now() - DAY_MS).toISOString();
const transfers = () => db.collection("paymentTransfers");
const refunds = () => db.collection("paymentRefunds");

/** What needs attention, and the totals only when asked: they add up every payout ever sent. */
export const getAdminFinanceOverview = onCall({region: "us-central1"}, async (request) => {
  await requireAdminPermission(request, "finance");
  if (record(request.data).totals === true) {
    const [sent, waiting] = await Promise.all([
      transfers().where("status", "==", "completed").aggregate({amount: AggregateField.sum("amount")}).get(),
      transfers().where("status", "in", UNSENT).aggregate({amount: AggregateField.sum("amount")}).get(),
    ]);
    return {totals: {sentAmount: number(sent.data().amount), waitingAmount: number(waiting.data().amount)}};
  }
  const cutoff = stuckBefore();
  const [failedPayouts, stuckPayouts, failedRefunds, stuckRefunds] = (await Promise.all([
    transfers().where("status", "==", "failed").count().get(),
    transfers().where("status", "in", UNSENT).where("updatedAt", "<=", cutoff).count().get(),
    refunds().where("status", "==", "failed").count().get(),
    refunds().where("status", "in", UNSENT).where("updatedAt", "<=", cutoff).count().get(),
  ])).map((result) => result.data().count);
  return {problems: {failedPayouts, stuckPayouts, failedRefunds, stuckRefunds}};
});

const MONEY_VIEWS = {
  payouts: {collection: "paymentTransfers", date: "updatedAt"},
  orders: {collection: "paymentSettlements", date: "createdAt"},
  refunds: {collection: "paymentRefunds", date: "updatedAt"},
} as const;
type MoneyView = keyof typeof MONEY_VIEWS;
const MONEY_STATUSES: Record<string, string[]> = {
  waiting: ["pending", "eligible"], sending: ["processing"], stuck: UNSENT, failed: ["failed"],
  partial: ["partially_completed"], done: ["completed"], cancelled: ["cancelled"],
};

function moneyRow(view: MoneyView, document: Snapshot, orderData: Record<string, unknown>) {
  const data = document.data(); const recipient = record(data.recipient);
  return {
    id: document.id, orderId: text(data.orderId), orderNumber: text(orderData.orderNumber) || null,
    storeName: text(record(orderData.store).name) || null, driverName: text(record(orderData.delivery).driverName) || null, customerName: text(record(orderData.customer).name) || null,
    currency: text(data.currency) || "usd", status: text(data.status) || "pending", lastError: text(data.lastError) || null,
    date: date(data[MONEY_VIEWS[view].date]),
    recipientType: text(recipient.type), attemptCount: number(data.attemptCount),
    scope: text(data.scope) || "full", reason: text(data.reason) || "other",
    amount: view === "refunds" ? number(record(data.allocation).totalAmount) : number(data.amount),
    storeAmount: number(data.storeAmount), driverAmount: number(data.driverAmount),
  };
}

/* The orders of one search, a few at a time, with their records. The cursor is the last order looked at. */
async function searchedMoney(view: MoneyView, status: string, search: NonNullable<ReturnType<typeof orderSearch>>, cursorId: unknown) {
  const found = await searchedOrders(db, search);
  const records: Array<{document: Snapshot; order: Snapshot}> = [];
  let cursor = await cursorDocument(db.collection("orders"), cursorId);
  const cutoff = stuckBefore();
  const wanted = (document: Snapshot) => {
    const data = document.data(); const saved = text(data.status) || "pending";
    if (view === "payouts" && (search.by === "store" || search.by === "driver") && record(data.recipient).type !== search.by) return false;
    if (status === "all") return true;
    const stuck = view !== "orders" && UNSENT.includes(saved) && (date(data.updatedAt) ?? cutoff) <= cutoff;
    return status === "stuck" ? stuck : !stuck && MONEY_STATUSES[status].includes(saved);
  };
  for (let round = 0; found && round < 10; round += 1) {
    const page = await listRows(found.query, cursor, found.accept);
    if (page.documents.length) {
      const matches = await db.collection(MONEY_VIEWS[view].collection).where("orderId", "in", page.documents.map(({id}) => id)).get();
      for (const order of page.documents) {
        records.push(...matches.docs.filter((document) => document.get("orderId") === order.id && wanted(document)).map((document) => ({document, order})));
        if (records.length >= ADMIN_PAGE_SIZE && (page.nextCursor || order !== page.documents.at(-1))) return {records, nextCursor: order.id};
      }
    }
    if (!page.nextCursor) return {records, nextCursor: null};
    cursor = await cursorDocument(db.collection("orders"), page.nextCursor);
    if (records.length === 0 && page.documents.length === 0) return {records, nextCursor: page.nextCursor};
  }
  return {records, nextCursor: found ? cursor?.id ?? null : null};
}

/** Payouts, completed orders or refunds: one page of a status, or of a search. */
export const getAdminMoneyRecords = onCall({region: "us-central1"}, async (request) => {
  await requireAdminPermission(request, "finance");
  const input = record(request.data); const status = text(input.status) || "all";
  const view = (["payouts", "orders", "refunds"] as const).find((value) => value === input.view);
  if (!view || (status !== "all" && !MONEY_STATUSES[status])) throw new HttpsError("invalid-argument", "Choose a valid list.");
  const search = orderSearch(input);
  if (search) {
    const {records, nextCursor} = await searchedMoney(view, status, search, input.cursor);
    return {records: records.map(({document, order}) => moneyRow(view, document, order.data())), nextCursor};
  }
  const {collection, date: dateField} = MONEY_VIEWS[view];
  let query: FirebaseFirestore.Query = db.collection(collection);
  if (status !== "all") query = query.where("status", "in", MONEY_STATUSES[status]);
  if (view !== "orders" && status === "stuck") query = query.where("updatedAt", "<=", stuckBefore());
  if (view !== "orders" && (status === "waiting" || status === "sending")) query = query.where("updatedAt", ">", stuckBefore());
  const {documents, nextCursor} = await listRows(query.orderBy(dateField, "desc"), await cursorDocument(db.collection(collection), input.cursor));
  const orderIds = [...new Set(documents.map((document) => text(document.get("orderId"))).filter(Boolean))];
  const orders = new Map((orderIds.length ? await db.getAll(...orderIds.map((id) => db.collection("orders").doc(id))) : []).map((order) => [order.id, order.data() ?? {}]));
  return {records: documents.map((document) => moneyRow(view, document, orders.get(text(document.get("orderId"))) ?? {})), nextCursor};
});

/*
 * The immutable ledger is the source for LIA revenue. We use allocation
 * events, rather than today's commission configuration, so historical
 * reporting remains correct after a commission rule changes.
 */
async function ledgerEvents(event: string, since: string | null): Promise<FirebaseFirestore.QueryDocumentSnapshot[]> {
  const documents: FirebaseFirestore.QueryDocumentSnapshot[] = [];
  let cursor: FirebaseFirestore.QueryDocumentSnapshot | undefined;
  while (true) {
    let query: FirebaseFirestore.Query = db.collection("paymentLedger").where("event", "==", event);
    if (since) query = query.where("createdAt", ">=", since);
    query = query.orderBy("createdAt", "desc").limit(500);
    if (cursor) query = query.startAfter(cursor);
    const page = await query.get();
    documents.push(...page.docs);
    cursor = page.docs.at(-1);
    if (page.size < 500 || !cursor) break;
  }
  return documents;
}

export const getAdminLiaFinanceReport = onCall({region: "us-central1", timeoutSeconds: 300}, async (request) => {
  await requireAdminPermission(request, "finance");
  /* No days means since the first order. Ledger dates are saved as text. */
  const days = number(record(request.data).days);
  const since = days > 0 ? new Date(Date.now() - days * DAY_MS).toISOString() : null;
  const sentTransfers = transfers().where("status", "==", "completed");
  const [allocations, completedRefunds, stripeFees, completedTransfers] = await Promise.all([
    ledgerEvents("allocation_created", since),
    ledgerEvents("refund_completed", since),
    ledgerEvents("stripe_processing_fee_recorded", since),
    (since ? sentTransfers.where("completedAt", ">=", since) : sentTransfers).aggregate({total: AggregateField.sum("amount")}).get(),
  ]);
  let grossCustomerPayments = 0; let grossPlatformRevenue = 0; let salesTaxCollected = 0; let driverTipsCollected = 0;
  type StoreReport = {
    storeId: string; storeName: string; orderIds: Set<string>;
    grossCustomerPayments: number; grossProductSales: number; salesTaxCollected: number;
    storeCommission: number; storeAllocation: number; storeRefundReversals: number;
    driverAllocation: number; driverTips: number; customerRefunds: number;
    liaRevenue: number; liaRefundImpact: number; stripeProcessingFees: number;
  };
  const orderIds = [...new Set([...allocations, ...completedRefunds, ...stripeFees].map((document) => text(document.data().orderId)).filter(Boolean))];
  const orderDocuments = new Map<string, FirebaseFirestore.DocumentSnapshot>();
  for (let start = 0; start < orderIds.length; start += 200) {
    const page = await db.getAll(...orderIds.slice(start, start + 200).map((id) => db.collection("orders").doc(id)));
    page.forEach((document) => orderDocuments.set(document.id, document));
  }
  const stores = new Map<string, StoreReport>();
  const storeForOrder = (orderId: string): StoreReport | null => {
    const order = orderDocuments.get(orderId)?.data() ?? {};
    const orderStore = record(order.store);
    const storeId = text(orderStore.id) || text(order.storeId);
    if (!storeId) return null;
    const existing = stores.get(storeId);
    if (existing) return existing;
    const created: StoreReport = {storeId, storeName: text(orderStore.name) || "Store", orderIds: new Set(), grossCustomerPayments: 0, grossProductSales: 0, salesTaxCollected: 0, storeCommission: 0, storeAllocation: 0, storeRefundReversals: 0, driverAllocation: 0, driverTips: 0, customerRefunds: 0, liaRevenue: 0, liaRefundImpact: 0, stripeProcessingFees: 0};
    stores.set(storeId, created);
    return created;
  };
  allocations.forEach((document) => {
    const data = document.data(); const metadata = record(data.metadata);
    grossCustomerPayments += number(data.amount);
    grossPlatformRevenue += number(metadata.platformRevenue);
    salesTaxCollected += number(metadata.salesTax);
    driverTipsCollected += number(metadata.driverTip);
    const orderId = text(data.orderId);
    const store = storeForOrder(orderId);
    if (!store) return;
    const order = orderDocuments.get(orderId)?.data() ?? {};
    const pricing = record(order.pricing);
    const grossProductSales = number(pricing.subtotalAmount);
    const commissionBasisPoints = number(metadata.storeCommissionBasisPoints);
    store.orderIds.add(orderId);
    store.grossCustomerPayments += number(data.amount);
    store.grossProductSales += grossProductSales;
    store.salesTaxCollected += number(metadata.salesTax);
    store.storeCommission += Math.round(grossProductSales * commissionBasisPoints / 10_000);
    store.storeAllocation += number(metadata.storeAmount);
    store.driverAllocation += number(metadata.driverAmount);
    store.driverTips += number(metadata.driverTip);
    store.liaRevenue += number(metadata.platformRevenue);
  });
  let refundAmount = 0; let platformRefundImpact = 0;
  completedRefunds.forEach((document) => {
    const data = document.data(); const metadata = record(data.metadata);
    refundAmount += number(data.amount);
    platformRefundImpact += number(metadata.platformRevenueReductionAmount);
    const store = storeForOrder(text(data.orderId));
    if (store) {
      store.customerRefunds += number(data.amount);
      store.storeRefundReversals += number(metadata.storeReversalAmount);
      store.liaRefundImpact += number(metadata.platformRevenueReductionAmount);
    }
  });
  const stripeProcessingFees = stripeFees.reduce(
    (total, document) => total + number(document.data().amount),
    0,
  );
  stripeFees.forEach((document) => {
    const store = storeForOrder(text(document.data().orderId));
    if (store) store.stripeProcessingFees += number(document.data().amount);
  });
  return {
    window: {allocationCount: allocations.length, limited: false},
    revenue: {grossCustomerPayments, grossPlatformRevenue, refundAmount, platformRefundImpact, stripeProcessingFees, netPlatformRevenue: grossPlatformRevenue - platformRefundImpact - stripeProcessingFees, salesTaxCollected, driverTipsCollected, participantTransfersCompleted: completedTransfers.data().total ?? 0},
    stores: [...stores.values()].map((store) => ({
      storeId: store.storeId,
      storeName: store.storeName,
      orderCount: store.orderIds.size,
      grossCustomerPayments: store.grossCustomerPayments,
      grossProductSales: store.grossProductSales,
      salesTaxCollected: store.salesTaxCollected,
      storeCommission: store.storeCommission,
      storeAllocation: store.storeAllocation,
      storeRefundReversals: store.storeRefundReversals,
      netStoreAllocation: store.storeAllocation - store.storeRefundReversals,
      driverAllocation: store.driverAllocation,
      driverTips: store.driverTips,
      customerRefunds: store.customerRefunds,
      liaRevenue: store.liaRevenue,
      liaRefundImpact: store.liaRefundImpact,
      stripeProcessingFees: store.stripeProcessingFees,
      netLiaRevenue: store.liaRevenue - store.liaRefundImpact - store.stripeProcessingFees,
    })).sort((first, second) => first.storeName.localeCompare(second.storeName)),
  };
});
