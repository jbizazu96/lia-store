"use client";

import dynamic from "next/dynamic";
import {useState} from "react";
import {AlertCircle, ArrowDownLeft, ChevronRight, Clock, type LucideIcon} from "lucide-react";
import type {StoreWorkspacePayout} from "@/services/store/storeWorkspaceClientService";
import {formatMoney} from "@/utils/formatMoney";
import {displayOrderNumber, formatOrderDate} from "@/utils/orderDisplay";

const PayoutDetailModal = dynamic(() => import("./PayoutDetailModal").then((module) => module.PayoutDetailModal));

const PAYOUT_STATUS: Record<StoreWorkspacePayout["status"], {label: string; badge: string; icon: LucideIcon; iconTone: string}> = {
  completed: {label: "Completed", badge: "bg-green-100 text-green-800", icon: ArrowDownLeft, iconTone: "bg-orange-50 text-orange-600"},
  pending: {label: "Pending", badge: "bg-amber-100 text-amber-900", icon: Clock, iconTone: "bg-amber-50 text-amber-700"},
  failed: {label: "Failed", badge: "bg-red-100 text-red-800", icon: AlertCircle, iconTone: "bg-red-50 text-red-700"},
};

export function PayoutStatusBadge({status}: {status: StoreWorkspacePayout["status"]}) {
  const {label, badge} = PAYOUT_STATUS[status];
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${badge}`}>{label}</span>;
}

/** Payout rows that open their details. */
export function PayoutList({payouts}: {payouts: StoreWorkspacePayout[]}) {
  const [selected, setSelected] = useState<StoreWorkspacePayout | null>(null);

  if (payouts.length === 0) {
    return (
      <div className="px-4 py-12 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <ArrowDownLeft aria-hidden="true" className="h-6 w-6" />
        </span>
        <p className="mt-3 font-semibold text-slate-900">No payouts yet</p>
        <p className="mt-1 text-sm text-slate-500">They will show up here after your orders are completed.</p>
      </div>
    );
  }

  return (
    <>
      <ul className="divide-y divide-slate-100">
        {payouts.map((payout) => {
          const {icon: Icon, iconTone} = PAYOUT_STATUS[payout.status];
          const date = payout.date ? new Date(payout.date) : null;

          return (
            <li key={payout.id}>
              <button
                type="button"
                onClick={() => setSelected(payout)}
                className="group flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-left outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-orange-500"
              >
                <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconTone}`}><Icon className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-900">{payout.orderNumber ? displayOrderNumber(payout.orderNumber) : payout.method}</span>
                  <span className="mt-0.5 block text-xs text-slate-500">{formatOrderDate(date && !Number.isNaN(date.getTime()) ? date : null)}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row-reverse sm:items-center sm:gap-4">
                  <span className="text-sm font-semibold tabular-nums text-slate-900 sm:w-24 sm:text-right">{formatMoney(payout.amount)}</span>
                  <PayoutStatusBadge status={payout.status} />
                </span>
                <ChevronRight aria-hidden="true" className="hidden h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-slate-500 sm:block" />
              </button>
            </li>
          );
        })}
      </ul>
      {selected && <PayoutDetailModal payout={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
