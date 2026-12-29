/*
|--------------------------------------------------------------------------
| Platform Daily Reporting Triggers
|--------------------------------------------------------------------------
|
| These triggers maintain small aggregate records. The report service owns
| idempotency, so retry delivery cannot inflate metrics.
|
*/

import {
  recordCustomerDailyReport,
  synchronizeStoreCustomerRelationship,
  synchronizeOrderDailyReport,
} from "../reporting/platformDailyReportService";
import {synchronizeStorePerformanceSummary} from "../reporting/storePerformanceSummaryService";
import type {Created, Written} from "../common/documentTasks";

export async function platformOrderDailyReport(event: Written<"orderId">): Promise<void> {
  const after = event.data?.after.exists
    ? event.data.after.data() as Record<string, unknown>
    : null;
  await Promise.all([
    synchronizeOrderDailyReport(event.params.orderId, after),
    synchronizeStoreCustomerRelationship(event.params.orderId, after),
    synchronizeStorePerformanceSummary(event.params.orderId),
  ]);
}

export async function platformCustomerDailyReport(event: Created<"userId">): Promise<void> {
  const data = event.data?.data() as Record<string, unknown> | undefined;
  if (!data || data.accountType !== "customer") return;
  await recordCustomerDailyReport(event.params.userId, data);
}
