/* How often an open order page asks the server for delivery news. */
export const DELIVERY_CHECK_MS = 30_000;

/* From "ready" until delivered, only the driver's app knows what happens next. */
const CHECKED_STATUSES = ["ready_for_pickup", "out_for_delivery"];

export function needsDeliveryChecks(order: {fulfillmentType?: string; status: string} | null | undefined): boolean {
  return Boolean(order && order.fulfillmentType !== "pickup" && CHECKED_STATUSES.includes(order.status));
}
