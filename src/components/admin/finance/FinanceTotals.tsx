"use client";

import {useState} from "react";
import {requestCardClass} from "@/components/admin/requests/RequestParts";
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

  return (
    <section aria-labelledby="totals-heading" className={`flex flex-col items-start p-5 sm:p-6 ${requestCardClass}`}>
      <h2 id="totals-heading" className="text-lg font-semibold text-slate-900">All payouts together</h2>
      {totals ? (
        <dl className="mt-3 w-full space-y-2">
          {[["Paid to stores and drivers", totals.sentAmount], ["Waiting to be paid", totals.waitingAmount]].map(([label, amount]) => (
            <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-4">
              <dt className="text-sm text-slate-600">{label}</dt>
              <dd className="break-words text-xl font-bold tracking-tight tabular-nums text-slate-900">{formatCents(Number(amount))}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <>
          <p className="mb-4 mt-1 text-sm text-slate-600">What stores and drivers got since the start, and what still waits.</p>
          <button data-admin-read-action type="button" disabled={state === "loading"} onClick={() => void load()} className={`mt-auto h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 ${focusRing}`}>{state === "loading" ? "Adding up…" : "Add them up"}</button>
          {state === "failed" && <p role="alert" className="mt-3 text-sm font-medium text-red-700">The totals didn’t load. Please try again.</p>}
        </>
      )}
    </section>
  );
}
