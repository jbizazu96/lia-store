/*
|--------------------------------------------------------------------------
| Order Investigation Projection Triggers
|--------------------------------------------------------------------------
|
| Keep the store-visible investigation projection synchronized whenever a
| private customer case or its related refund changes.
|
*/

import {
  syncOrderInvestigation,
} from "../services/order/orderInvestigationService";
import type {Written} from "../common/documentTasks";

function orderId(
  data: Record<string, unknown> | undefined
): string {
  return typeof data?.orderId === "string"
    ? data.orderId.trim()
    : "";
}

export async function refundClaimOrderInvestigationSync(event: Written<"claimId">): Promise<void> {
  await syncOrderInvestigation(
    orderId(event.data?.after.data() ?? event.data?.before.data())
  );
}

export async function orderSupportOrderInvestigationSync(event: Written<"requestId">): Promise<void> {
  await syncOrderInvestigation(
    orderId(event.data?.after.data() ?? event.data?.before.data())
  );
}

export async function paymentRefundOrderInvestigationSync(event: Written<"refundId">): Promise<void> {
  await syncOrderInvestigation(
    orderId(event.data?.after.data() ?? event.data?.before.data())
  );
}
