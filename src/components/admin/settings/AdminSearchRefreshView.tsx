"use client";

import {useState} from "react";
import {CheckCircle, LoaderCircle} from "lucide-react";
import {SettingsCard, SettingsPage} from "@/components/admin/settings/SettingsParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";

const stores = (count: number) => `${count} ${count === 1 ? "store" : "stores"}`;

export function AdminSearchRefreshView() {
  const writable = useAdminAccess().canWrite("settings");
  const [state, setState] = useState<"ready" | "running" | "done" | "failed">("ready");
  const [count, setCount] = useState(0);

  const refresh = async () => {
    setState("running");
    setCount(0);
    try {
      let after: string | undefined;
      let total = 0;
      do {
        const batch = await adminWorkspaceClientService.reindexCatalogSearch(after);
        total += batch.storesProcessed;
        setCount(total);
        after = batch.nextAfterStoreId ?? undefined;
      } while (after);
      setState("done");
    } catch (reason) {
      console.error("Failed to refresh search:", reason);
      setState("failed");
    }
  };

  return (
    <SettingsPage title="Store and product search" note="Search updates by itself when a store changes something.">
      <SettingsCard title="Refresh search" note="Use this if a store or product is missing from search, or shows old details. It can take a few minutes, and customers can keep shopping.">
        {writable && (
          <button type="button" disabled={state === "running"} onClick={() => void refresh()} className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 sm:h-11 ${focusRing}`}>
            {state === "running" && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {state === "running" ? "Refreshing…" : "Refresh search"}
          </button>
        )}
        <div role="status" className="text-sm">
          {state === "running" && <p className="text-slate-600">{count > 0 ? `${stores(count)} done so far. ` : ""}Keep this page open.</p>}
          {state === "done" && <p className="flex items-center gap-2 font-medium text-green-800"><CheckCircle aria-hidden="true" className="h-4 w-4" /> Search is up to date for {stores(count)}.</p>}
          {state === "failed" && <p className="font-medium text-red-700">It stopped{count > 0 ? ` after ${stores(count)}` : ""}. Please try again. It’s safe to run more than once.</p>}
        </div>
      </SettingsCard>
    </SettingsPage>
  );
}
