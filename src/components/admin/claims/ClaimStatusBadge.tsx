import {CLAIM_STATUSES} from "@/utils/refundClaims";
import {sentenceLabel} from "@/utils/adminOrders";

export function ClaimStatusBadge({status}: {status: string}) {
  const config = CLAIM_STATUSES.find(({value}) => value === status);
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${config?.color ?? "bg-slate-100 text-slate-700"}`}>{config?.label ?? sentenceLabel(status)}</span>;
}
