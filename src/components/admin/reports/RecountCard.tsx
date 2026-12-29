"use client";

import {useState} from "react";
import {CheckCircle, LoaderCircle} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {useConfirmation} from "@/context/ConfirmationContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";

/** Counts every order and customer again. Nothing is counted twice, so it is safe to repeat. */
export function RecountCard({onDone}: {onDone: () => void}) {
  const {confirm} = useConfirmation();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");

  const recount = async () => {
    if (!await confirm({title: "Count everything again?", message: "LIA goes through every order and customer. It can take a few minutes, so keep this page open.", confirmLabel: "Count again", cancelLabel: "Cancel"})) return;
    setBusy(true);
    setError("");
    setProgress("Counting…");
    let orders = 0;
    let customers = 0;
    let orderCursor: string | undefined;
    let customerCursor: string | undefined;
    let ordersDone = false;
    let customersDone = false;
    try {
      while (!ordersDone || !customersDone) {
        const result = await adminWorkspaceClientService.backfillPlatformReports({orderCursor, customerCursor, ordersDone, customersDone});
        orders += result.ordersScanned;
        customers += result.customersScanned;
        orderCursor = result.nextOrderCursor ?? undefined;
        customerCursor = result.nextCustomerCursor ?? undefined;
        ordersDone = !orderCursor;
        customersDone = !customerCursor;
        setProgress(`${orders.toLocaleString("en-US")} orders and ${customers.toLocaleString("en-US")} customers checked`);
      }
      onDone();
    } catch (reason) {
      setProgress("");
      setError(reason instanceof Error ? reason.message : "The count stopped. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="recount-heading" className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <h2 id="recount-heading" className="text-base font-semibold text-slate-900">Numbers look wrong?</h2>
        <p className="mt-0.5 text-sm text-slate-500">Reports update by themselves. If something is missing, count every order and customer again.</p>
        {progress && <p role="status" className={`mt-2 flex items-center gap-1.5 text-sm font-medium ${busy ? "text-slate-700" : "text-green-700"}`}>{!busy && <CheckCircle aria-hidden="true" className="h-4 w-4" />} {progress}</p>}
        {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700">{error}</p>}
      </div>
      <button type="button" disabled={busy} onClick={() => void recount()} className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}>
        {busy && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Count again
      </button>
    </section>
  );
}
