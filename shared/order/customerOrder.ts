/* An order in the customer's words, the same in the app and on the website. */
import type {Order, OrderStatus} from "../types/order";

export interface Step {
  title: string;
  detail?: string;
  done: boolean;
  current?: boolean;
  /* An ending the customer didn't want, such as "Cancelled". */
  bad?: boolean;
}

export type RefundReason =
  | "missing_items" | "incorrect_items" | "damaged_items" | "quality_issue"
  | "delivery_failed" | "pickup_failed" | "duplicate_charge" | "other";

export interface RefundClaim {
  reason: RefundReason;
  description: string;
  status: string;
  createdAt: string | null;
  decisionReason: string | null;
  decisionAt: string | null;
  refundStatus: string | null;
  refundCompletedAt: string | null;
  hasPhotoEvidence: boolean;
}

export type OrderHelpTopic = "late_delivery" | "missing_items" | "contact_support";

export const ORDER_HELP_TOPICS: readonly (readonly [OrderHelpTopic, string])[] = [
  ["late_delivery", "Late order"],
  ["missing_items", "Missing items"],
  ["contact_support", "Something else"],
];

type Fulfillment = Order["fulfillmentType"];

const STEPS: OrderStatus[] = [
  "pending", "accepted", "preparing", "ready_for_pickup", "out_for_delivery", "completed",
];

/* The status in the customer's words. "Pending" means nothing to them. */
export function orderStatusLabel(status: OrderStatus, type: Fulfillment): string {
  const pickup = type === "pickup";
  const labels: Record<OrderStatus, string> = {
    pending: "Waiting for the store",
    accepted: "Accepted by the store",
    preparing: "Being prepared",
    ready_for_pickup: pickup ? "Ready for pickup" : "Ready for the driver",
    out_for_delivery: "On the way",
    completed: pickup ? "Picked up" : "Delivered",
    cancelled: "Cancelled",
  };
  return labels[status] ?? labels.pending;
}

export function isOrderActive({status}: Pick<Order, "status">): boolean {
  return status !== "completed" && status !== "cancelled";
}

const dateParts = {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"} as const;
const dateTime = new Intl.DateTimeFormat("en-US", dateParts);
const dateTimeWithYear = new Intl.DateTimeFormat("en-US", {...dateParts, year: "numeric"});

export function formatDateTime(value: Date | string | null | undefined): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (!date || Number.isNaN(date.getTime())) return "";
  const thisYear = date.getFullYear() === new Date().getFullYear();
  return (thisYear ? dateTime : dateTimeWithYear).format(date);
}

export function orderSteps(order: Pick<Order, "status" | "fulfillmentType" | "statusHistory">): Step[] {
  const {status, fulfillmentType, statusHistory = []} = order;
  const timeOf = (key: OrderStatus) =>
    formatDateTime(statusHistory.find((entry) => entry.status === key)?.timestamp);
  const cancelled = status === "cancelled";
  const position = STEPS.indexOf(status);
  const steps = STEPS
    .filter((key) => fulfillmentType !== "pickup" || key !== "out_for_delivery")
    .map((key) => ({
      /* Once the store answers, nobody is waiting any more. */
      title: key === "pending" && status !== "pending" ? "Order sent" : orderStatusLabel(key, fulfillmentType),
      detail: timeOf(key),
      /* A cancelled order keeps only the steps that really happened. */
      done: cancelled ? Boolean(timeOf(key)) : STEPS.indexOf(key) < position || status === "completed",
      current: !cancelled && status !== "completed" && key === status,
    }));
  return cancelled
    ? [
      ...steps.filter(({done}) => done),
      {title: orderStatusLabel("cancelled", fulfillmentType), detail: timeOf("cancelled"), done: false, bad: true},
    ]
    : steps;
}

/* What the status means for the customer, in one or two short sentences. */
export function orderStatusText(order: Pick<Order, "status" | "fulfillmentType" | "statusHistory" | "cancellationReason">): string {
  const {status, statusHistory = [], cancellationReason} = order;
  const pickup = order.fulfillmentType === "pickup";
  const received = formatDateTime(statusHistory.findLast((entry) => entry.status === "completed")?.timestamp);
  const texts: Record<OrderStatus, string> = {
    pending: "The store has your order and needs to accept it.",
    accepted: "The store will start preparing it.",
    preparing: "The store is getting your items ready.",
    ready_for_pickup: pickup
      ? "Go to the store and show your pickup code."
      : "Your items are packed. The driver picks them up next.",
    out_for_delivery: "The driver has your order and is coming to you.",
    completed: received || (pickup ? "You have your order." : "Your order arrived."),
    cancelled: cancellationReason?.trim() || "The store didn't give a reason.",
  };
  return texts[status] ?? texts.pending;
}

/* An order in four parts, short enough to name side by side. */
export function orderStages({status, fulfillmentType}: Pick<Order, "status" | "fulfillmentType">):
{titles: string[]; current: number} {
  const pickup = fulfillmentType === "pickup";
  const positions: Partial<Record<OrderStatus, number>> = {
    accepted: 1, preparing: 1, ready_for_pickup: pickup ? 2 : 1, out_for_delivery: 2, completed: 3,
  };
  return {
    titles: ["Sent", "Preparing", ...(pickup ? ["Ready", "Picked up"] : ["On the way", "Delivered"])],
    current: positions[status] ?? 0,
  };
}

/* When the order reached each of its four parts. Null for what is still to come, or wasn't kept. */
export function orderStageTimes(order: Pick<Order, "status" | "fulfillmentType" | "statusHistory" | "createdAt">): (Date | null)[] {
  const {fulfillmentType, statusHistory = [], createdAt} = order;
  const {titles, current} = orderStages(order);
  return titles.map((_, stage) => {
    if (stage > current) return null;
    if (stage === 0) return createdAt;
    return statusHistory.find(({status}) => orderStages({status, fulfillmentType}).current === stage)?.timestamp ?? null;
  });
}

/* What the customer should know first about a refund request. */
export function refundHeadline({status, refundStatus}: Pick<RefundClaim, "status" | "refundStatus">): string {
  if (status === "rejected") return "Your refund wasn't approved";
  if (refundStatus === "completed") return "You got your refund";
  return status === "approved" ? "Your refund is approved" : "We're reviewing your request";
}

/* The time the customer chose, in the store's timezone; "" for as soon as possible. */
export function scheduledTime({fulfillmentTiming, scheduling}: Pick<Order, "fulfillmentTiming" | "scheduling">): string {
  if (fulfillmentTiming !== "scheduled" || !scheduling?.windowStart || !scheduling.windowEnd) return "";
  const part = (options: Intl.DateTimeFormatOptions, date: Date) =>
    new Intl.DateTimeFormat("en-US", {...options, timeZone: scheduling.timezone}).format(date);
  const day = part({weekday: "short", month: "short", day: "numeric"}, scheduling.windowStart);
  const start = part({hour: "numeric", minute: "2-digit"}, scheduling.windowStart);
  const end = part({hour: "numeric", minute: "2-digit"}, scheduling.windowEnd);
  return `${day}, ${start} – ${end}`;
}

/* Refunds can be asked for once an order has ended. */
export function canRequestRefund({status}: Pick<Order, "status">): boolean {
  return status === "completed" || status === "cancelled";
}

/* The reasons the server accepts for this order. */
export function refundReasons({status, fulfillmentType}: Pick<Order, "status" | "fulfillmentType">):
readonly (readonly [RefundReason, string])[] {
  const failed = fulfillmentType === "pickup"
    ? ["pickup_failed", "Pickup problem"] as const
    : ["delivery_failed", "Delivery problem"] as const;
  if (status === "cancelled") return [failed];
  return [
    ["missing_items", "Missing item"],
    ["incorrect_items", "Wrong item"],
    ["damaged_items", "Damaged item"],
    ["quality_issue", "Poor quality"],
    failed,
    ["duplicate_charge", "Charged twice"],
    ["other", "Something else"],
  ];
}

export function refundNeedsPhoto(reason: RefundReason | null): boolean {
  return reason === "damaged_items" || reason === "quality_issue";
}

export function refundSteps(claim: Pick<RefundClaim,
"status" | "createdAt" | "decisionAt" | "refundStatus" | "refundCompletedAt">): Step[] {
  const approved = claim.status === "approved";
  const rejected = claim.status === "rejected";
  const decided = approved || rejected;
  const refunded = claim.refundStatus === "completed";
  const steps: Step[] = [
    {title: "Sent", detail: formatDateTime(claim.createdAt), done: true},
    {title: "LIA reviews your request", done: decided, current: !decided},
  ];
  if (rejected) {
    return [...steps, {title: "Not approved", detail: formatDateTime(claim.decisionAt), done: false, bad: true}];
  }
  return [
    ...steps,
    {title: "Approved", detail: approved ? formatDateTime(claim.decisionAt) : "", done: approved},
    {
      title: "Refunded",
      detail: refunded ? formatDateTime(claim.refundCompletedAt) : "",
      done: refunded,
      current: approved && !refunded,
    },
  ];
}
