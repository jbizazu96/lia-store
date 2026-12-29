import {CheckCircle, Clock, XCircle, type LucideIcon} from "lucide-react";
import type {AdminRefundClaimDetail} from "@/types/adminWorkspace";
import {formatCents, sentenceLabel} from "@/utils/adminOrders";

export const CLAIM_STATUSES: Array<{value: string; label: string; color: string; icon: LucideIcon}> = [
  {value: "pending_review", label: "To review", color: "bg-amber-100 text-amber-900", icon: Clock},
  {value: "approved", label: "Approved", color: "bg-green-100 text-green-800", icon: CheckCircle},
  {value: "rejected", label: "Rejected", color: "bg-red-100 text-red-800", icon: XCircle},
];

const REASON_LABELS: Record<string, string> = {
  incorrect_items: "Wrong items",
  quality_issue: "Poor quality",
  duplicate_charge: "Charged twice",
  other: "Something else",
};

export function claimReasonLabel(reason: string): string {
  return REASON_LABELS[reason] ?? (sentenceLabel(reason) || "Refund claim");
}

/** Customers can't send these claims without a photo. */
export function claimNeedsPhoto(reason: string): boolean {
  return reason === "damaged_items" || reason === "quality_issue";
}

type Pricing = AdminRefundClaimDetail["order"]["pricing"];
export type RefundPart = Exclude<keyof Pricing, "totalAmount">;

export const REFUND_PARTS: Array<{key: RefundPart; label: string}> = [
  {key: "merchandiseAmount", label: "Products"},
  {key: "taxAmount", label: "Sales tax"},
  {key: "deliveryFeeAmount", label: "Delivery fee"},
  {key: "serviceFeeAmount", label: "Service fee"},
  {key: "driverTipAmount", label: "Driver tip"},
];

/** Reads typed dollars as cents. Empty is 0; anything unclear is null. */
export function dollarsToCents(value: string): number | null {
  const typed = value.trim().replace(/^\$/, "");
  if (!typed) return 0;
  const match = /^(\d{0,7})(?:\.(\d{0,2}))?$/.exec(typed);
  if (!match || typed === ".") return null;
  return Number(match[1] || 0) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

export interface PartialRefund {
  amounts: Record<RefundPart, number>;
  errors: Partial<Record<RefundPart, string>>;
  total: number;
  /** Every part is returned, which the server must handle as a full refund. */
  everything: boolean;
}

export function partialRefund(typed: Partial<Record<RefundPart, string>>, paid: Pricing): PartialRefund {
  const amounts = {} as PartialRefund["amounts"];
  const errors: PartialRefund["errors"] = {};
  REFUND_PARTS.forEach(({key}) => {
    const cents = dollarsToCents(typed[key] ?? "");
    if (cents === null) errors[key] = "Use an amount like 4.50";
    else if (cents > paid[key]) errors[key] = `The most is ${formatCents(paid[key])}`;
    amounts[key] = cents ?? 0;
  });
  const total = REFUND_PARTS.reduce((sum, {key}) => sum + amounts[key], 0);
  return {amounts, errors, total, everything: total > 0 && REFUND_PARTS.every(({key}) => amounts[key] === paid[key])};
}
