import {AlertTriangle, CalendarClock, CheckCircle, Clock, LoaderCircle, MessageSquareMore, RotateCcw, XCircle, type LucideIcon} from "lucide-react";
import type {AdminAccountDeletionRequestDetail, AdminAccountDeletionStatus} from "@/types/adminWorkspace";
import {sentenceLabel} from "@/utils/adminOrders";

type OwnerType = AdminAccountDeletionRequestDetail["ownerType"];

interface DeletionStatus {
  label: string;
  color: string;
  icon: LucideIcon;
}

/** The statuses an administrator can filter by, in the order they happen. */
export const DELETION_STATUSES: Array<DeletionStatus & {value: AdminAccountDeletionStatus; empty: string}> = [
  {value: "pending_review", label: "To review", color: "bg-orange-100 text-orange-800", icon: Clock, empty: "Nothing to review"},
  {value: "more_information_required", label: "Waiting for a reply", color: "bg-amber-100 text-amber-900", icon: MessageSquareMore, empty: "Not waiting for anyone"},
  {value: "approved", label: "Scheduled", color: "bg-blue-100 text-blue-800", icon: CalendarClock, empty: "Nothing scheduled"},
  {value: "failed", label: "Didn’t finish", color: "bg-red-100 text-red-800", icon: AlertTriangle, empty: "No problems"},
  {value: "completed", label: "Deleted", color: "bg-slate-200 text-slate-800", icon: CheckCircle, empty: "No deleted accounts"},
  {value: "rejected", label: "Rejected", color: "bg-slate-200 text-slate-800", icon: XCircle, empty: "No rejected requests"},
];

/* The server can also return these for one request, but has no list for them. */
const OTHER_STATUSES: Record<string, DeletionStatus> = {
  scheduled: {label: "Scheduled", color: "bg-blue-100 text-blue-800", icon: CalendarClock},
  processing: {label: "Deleting now", color: "bg-blue-100 text-blue-800", icon: LoaderCircle},
  cancelled: {label: "Account kept", color: "bg-green-100 text-green-800", icon: RotateCcw},
};

export function deletionStatus(status: string): DeletionStatus {
  return DELETION_STATUSES.find(({value}) => value === status) ?? OTHER_STATUSES[status] ?? {label: sentenceLabel(status), color: "bg-slate-200 text-slate-800", icon: Clock};
}

export function deletionStatusFrom(value: string | null | undefined): AdminAccountDeletionStatus | null {
  return DELETION_STATUSES.find((status) => status.value === value)?.value ?? null;
}

const REASONS: Record<string, string> = {
  no_longer_needed: "No longer needs it",
  privacy_concerns: "Worried about privacy",
  created_by_mistake: "Created by mistake",
  switching_platforms: "Moving to another service",
  service_dissatisfaction: "Not happy with LIA",
  other: "Another reason",
};

export function deletionReason(code: string): string {
  return REASONS[code] ?? sentenceLabel(code);
}

/** What the deletion does to each kind of account, as the server does it. */
export const DELETION_EFFECTS: Record<OwnerType, {account: string; removed: string[]; kept: string; blockedBy: string}> = {
  customer: {
    account: "Customer account",
    removed: ["Sign-in and profile", "Photos and saved addresses", "Cart and saved cards"],
    kept: "Orders, refund claims and reviews stay, shown as “Deleted customer”.",
    blockedBy: "an open order or an unfinished refund",
  },
  store: {
    account: "Store account",
    removed: ["Sign-in and store page", "Products, photos and reviews", "Stripe payout account"],
    kept: "Past orders stay, shown as “Deleted store”.",
    blockedBy: "an open order, an unfinished refund or money still in Stripe",
  },
  driver: {
    account: "Driver account",
    removed: ["Sign-in and driver profile", "Photos and documents", "Shipday and Stripe payout accounts"],
    kept: "Past deliveries stay, shown as “Deleted driver”.",
    blockedBy: "an open delivery, an unfinished refund or money still in Stripe",
  },
};

const STEPS: Record<string, string> = {
  validating_account: "Checking the account",
  checking_active_orders: "Checking for open orders",
  checking_outstanding_payouts: "Checking for unpaid money",
  deleting_shipday_carrier: "Removing the driver from Shipday",
  deleting_storage: "Deleting photos and files",
  closing_stripe_account: "Closing the Stripe account",
  deleting_firestore: "Deleting account information",
  deleting_authentication: "Deleting the sign-in",
  verifying_deletion: "Making sure everything is gone",
};
const CHECKS = ["validating_account", "checking_active_orders", "checking_outstanding_payouts"];

export function deletionStep(step: string): string {
  return STEPS[step] ?? sentenceLabel(step);
}

/** Nothing is deleted until every check passes. After a second try, an earlier one may have gone further. */
export function mayBePartlyDeleted({failedStep, attemptCount}: Pick<AdminAccountDeletionRequestDetail["workflow"], "failedStep" | "attemptCount">): boolean {
  return attemptCount > 1 || (attemptCount > 0 && !CHECKS.includes(failedStep ?? ""));
}

function utcDay(now: Date, daysAhead: number): string {
  const day = new Date(now);
  day.setUTCDate(day.getUTCDate() + daysAhead);
  return day.toISOString().slice(0, 10);
}

/** The days the server accepts, which it counts in UTC. */
export function deletionDateLimits(now = new Date()): {first: string; usual: string; last: string} {
  return {first: utcDay(now, 1), usual: utcDay(now, 30), last: utcDay(now, 90)};
}
