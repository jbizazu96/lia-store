import {onDocumentWritten} from "firebase-functions/v2/firestore";
import {synchronizeStorePerformanceSummary} from "../reporting/storePerformanceSummaryService";
import type {Written} from "../common/documentTasks";

export const storeSettlementPerformanceSummarySync = onDocumentWritten(
  {document: "paymentSettlements/{orderId}", region: "us-central1", database: "default"},
  async (event) => synchronizeStorePerformanceSummary(event.params.orderId),
);

export async function storeRefundPerformanceSummarySync(event: Written<"refundId">): Promise<void> {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  const orderIds = [...new Set([before?.orderId, after?.orderId].filter((value): value is string => typeof value === "string" && value.length > 0))];
  await Promise.all(orderIds.map(synchronizeStorePerformanceSummary));
}
