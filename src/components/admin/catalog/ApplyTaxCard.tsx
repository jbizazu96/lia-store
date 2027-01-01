"use client";

import {useState} from "react";
import {CatalogHelp} from "@/components/admin/catalog/CatalogParts";
import {useConfirmation} from "@/context/ConfirmationContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";

interface Totals {scanned: number; classified: number; reactivated: number; deactivated: number; unchanged: number}

const RESULTS: Array<{key: keyof Totals; label: string}> = [
  {key: "classified", label: "Got a tax type"},
  {key: "reactivated", label: "Back on sale"},
  {key: "deactivated", label: "Hidden until the store picks one"},
  {key: "unchanged", label: "Already right"},
];

/** Gives existing products the tax type of their category. */
export function ApplyTaxCard() {
  const {confirm} = useConfirmation();
  const [running, setRunning] = useState(false);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [error, setError] = useState("");

  const apply = async () => {
    const agreed = await confirm({
      title: "Update every product’s tax type?",
      message: "Products with no valid tax type get the one from their category. If LIA can’t tell which one is right, customers won’t see the product until its store picks one.",
      confirmLabel: "Update products",
      cancelLabel: "Not now",
    });
    if (!agreed) return;
    setRunning(true);
    setError("");
    const sum: Totals = {scanned: 0, classified: 0, reactivated: 0, deactivated: 0, unchanged: 0};
    setTotals(null);
    let cursor: string | undefined;
    try {
      do {
        const result = await adminWorkspaceClientService.backfillProductTaxClassifications(cursor);
        for (const key of Object.keys(sum) as Array<keyof Totals>) sum[key] += result[key];
        cursor = result.nextCursor ?? undefined;
      } while (cursor);
    } catch (reason) {
      setError(`${reason instanceof Error ? reason.message : "LIA could not update every product."}${sum.scanned > 0 ? " Some products were already updated. You can run it again." : ""}`);
    } finally {
      if (sum.scanned > 0) setTotals(sum);
      setRunning(false);
    }
  };

  return (
    <CatalogHelp id="apply-tax-heading" title="Changed a tax type?" text="Products keep their old tax type until you update them." button="Update products" busyButton="Updating products…" busy={running} disabled={false} onClick={() => void apply()}>
      {error && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{error}</p>}
      {totals && (
        <div role="status" className="mt-5 border-t border-slate-100 pt-5">
          <p className="text-sm font-semibold text-slate-900">{totals.scanned.toLocaleString("en-US")} products checked</p>
          <dl className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {RESULTS.map(({key, label}) => <div key={key} className="flex flex-col-reverse justify-end"><dt className="text-sm text-slate-500">{label}</dt><dd className="text-lg font-semibold tabular-nums text-slate-900">{totals[key].toLocaleString("en-US")}</dd></div>)}
          </dl>
        </div>
      )}
    </CatalogHelp>
  );
}
