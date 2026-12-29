import {Ban, CheckCircle, Clock, XCircle, type LucideIcon} from "lucide-react";
import type {AdminApplicationStatus} from "@/types/adminWorkspace";

export type ReviewStatus = Exclude<AdminApplicationStatus, "draft">;

/** The statuses an administrator can filter store and driver applications by. */
export const APPLICATION_STATUSES: Array<{value: ReviewStatus; label: string; color: string; icon: LucideIcon}> = [
  {value: "pending_review", label: "To review", color: "bg-orange-100 text-orange-800", icon: Clock},
  {value: "approved", label: "Approved", color: "bg-green-100 text-green-800", icon: CheckCircle},
  {value: "rejected", label: "Rejected", color: "bg-red-100 text-red-800", icon: XCircle},
  {value: "suspended", label: "Suspended", color: "bg-slate-200 text-slate-800", icon: Ban},
];

export function reviewStatusFrom(value: string | null | undefined): ReviewStatus | null {
  return APPLICATION_STATUSES.find((status) => status.value === value)?.value ?? null;
}
