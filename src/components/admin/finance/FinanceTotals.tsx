"use client";

import {useState} from "react";
import {focusRing} from "@/components/store/StoreFormFields";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminFinanceTotals} from "@/types/adminWorkspace";
import {formatCents} from "@/utils/adminOrders";

/** Adds up every payout, so it only runs when asked. */
export function FinanceTotals() {
  const [totals, setTotals] = useState<AdminFinanceTotals | null>(null);
  const [state, setState] = useState<"ready" | "loading" | "failed">("ready");

  const load = async () => {
    setState("loading");
    try {
      setTotals(await adminWorkspaceClientService.getFinanceTotals());
      setState("ready");
    } catch (error) {
      console.error("Failed to add up the payouts:", error);
      setState("failed");
    }
  };

  if (totals) return (
    <dl className="grid grid-cols-2 gap-3 sm:gap-4">
      {[["Paid to stores and drivers", totals.sentAmount], ["Waiting to be paid", totals.waitingAmount]].map(([label, amount]) => (
        <div key={label} className="flex flex-col-reverse rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
          <dt className="mt-0.5 text-sm text-slate-500">{label}</dt>
          <dd className="break-words text-lg font-bold tracking-tight tabular-nums text-slate-900 sm:text-2xl">{formatCents(Number(amount))}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button data-admin-read-action type="button" disabled={state === "loading"} onClick={() => void load()} className={`h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 ${focusRing}`}>{state === "loading" ? "Adding up…" : "Show payout totals"}</button>
      {state === "failed" && <p role="alert" className="text-sm font-medium text-red-700">The totals didn’t load. Please try again.</p>}
    </div>
  );
}
