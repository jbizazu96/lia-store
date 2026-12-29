"use client";

import {useState} from "react";
import {LoaderCircle} from "lucide-react";
import {reviewCardClass} from "@/components/admin/review/ReviewParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {useConfirmation} from "@/context/ConfirmationContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";

type MatchResult = Awaited<ReturnType<typeof adminWorkspaceClientService.backfillDeliveryZoneAssignments>>;

const GROUPS = [
  {key: "customers", label: "Customers"},
  {key: "stores", label: "Stores"},
  {key: "drivers", label: "Drivers"},
] as const;

/** Puts existing accounts in the zone their address belongs to. */
export function MatchAccountsCard() {
  const {confirm} = useConfirmation();
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [error, setError] = useState("");

  const match = async () => {
    const agreed = await confirm({
      title: "Update everyone’s zone?",
      message: "LIA checks every customer, store and driver address against the zones that are on. This can change the prices they see. Zones an admin picked by hand stay the same.",
      confirmLabel: "Update zones",
      cancelLabel: "Not now",
    });
    if (!agreed) return;
    setRunning(true);
    setError("");
    setResult(null);
    try {
      setResult(await adminWorkspaceClientService.backfillDeliveryZoneAssignments());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The accounts could not be updated. Please try again.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <section aria-labelledby="match-heading" className={reviewCardClass}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h2 id="match-heading" className="text-base font-semibold text-slate-900">Changed a zone?</h2>
          <p className="mt-0.5 text-sm text-slate-500">Accounts keep their old zone until you update them.</p>
        </div>
        <button type="button" disabled={running} onClick={() => void match()} className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}>
          {running && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {running ? "Updating accounts…" : "Update accounts"}
        </button>
      </div>
      {error && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{error}</p>}
      {result && (
        <div role="status" className="mt-5 border-t border-slate-100 pt-5">
          <p className="text-sm font-semibold text-slate-900">Accounts updated</p>
          <dl className="mt-3 grid gap-4 sm:grid-cols-3">
            {GROUPS.map(({key, label}) => {
              const counts = result[key];
              const notes = [
                counts.defaultPricing > 0 && `${counts.defaultPricing} outside every zone`,
                counts.missingAddress > 0 && `${counts.missingAddress} with no address`,
                counts.skippedAdmin > 0 && `${counts.skippedAdmin} set by an admin`,
              ].filter(Boolean);
              return (
                <div key={key}>
                  <dt className="text-sm text-slate-500">{label}</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">{counts.matched} of {counts.scanned} matched</dd>
                  {notes.map((note) => <dd key={String(note)} className="mt-0.5 text-xs text-slate-500">{note}</dd>)}
                </div>
              );
            })}
          </dl>
        </div>
      )}
    </section>
  );
}
