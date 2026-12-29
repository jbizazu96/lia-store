import {CalendarClock, CheckCircle, CircleOff, History, type LucideIcon} from "lucide-react";
import type {StoreSaleStatus} from "@/types/storeSale";

export const SALE_STATUS: Record<StoreSaleStatus, {label: string; color: string; icon: LucideIcon}> = {
  live: {label: "On now", color: "bg-green-100 text-green-800", icon: CheckCircle},
  scheduled: {label: "Scheduled", color: "bg-blue-100 text-blue-800", icon: CalendarClock},
  ended: {label: "Ended", color: "bg-slate-200 text-slate-800", icon: History},
  stopped: {label: "Turned off by LIA", color: "bg-red-100 text-red-800", icon: CircleOff},
};

export const SALE_STATUSES = Object.keys(SALE_STATUS) as StoreSaleStatus[];

export function SaleStatusBadge({status}: {status: StoreSaleStatus}) {
  const {label, color} = SALE_STATUS[status];
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>{label}</span>;
}
