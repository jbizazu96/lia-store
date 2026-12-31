"use client";

import {useCallback, useEffect, useState} from "react";
import {PagedList} from "@/components/store/PagedList";
import {FormCard} from "@/components/store/StoreFormFields";
import {lastStorePage, storeWorkspaceClientService, type StoreSettingsAuditEntry} from "@/services/store/storeWorkspaceClientService";
import {formatOrderDate} from "@/utils/orderDisplay";
import {changedFieldLabels} from "@/utils/storeSettings";
import {SettingsLoadError, SettingsLoading} from "./SettingsStates";

const ACTIONS: Record<string, string> = {
  settings_profile_updated: "Profile updated",
  settings_business_updated: "Business info updated",
  settings_schedule_updated: "Opening hours updated",
  settings_fulfillment_updated: "Delivery and pickup updated",
  settings_notifications_updated: "Notifications updated",
};

function actionLabel(action: string): string {
  const words = action.replace(/^settings_/, "").replaceAll("_", " ");
  return ACTIONS[action] ?? words.charAt(0).toUpperCase() + words.slice(1);
}

export function SettingsActivitySection() {
  const [entries, setEntries] = useState<StoreSettingsAuditEntry[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setEntries((await storeWorkspaceClientService.getSettingsAudit()).entries);
    } catch {
      setError("Recent changes could not be loaded.");
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      setEntries(lastStorePage.settingsAudit()?.entries ?? null);
      void load();
    });
  }, [load]);

  return (
    <FormCard title="Settings updates" description="Check here if something looks different from what you remember.">
      {error ? <SettingsLoadError message={error} onRetry={() => void load()} /> : !entries ? <SettingsLoading label="Loading recent changes" /> : entries.length === 0 ? <p className="text-sm text-slate-500">No changes yet.</p> : (
        <PagedList label="Settings update pages" items={entries}>{(pageEntries) => <ol className="space-y-5">
          {pageEntries.map((entry) => (
            <li key={entry.id} className="flex gap-3">
              <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-orange-500" />
              <div className="min-w-0 flex-1 sm:flex sm:items-start sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{actionLabel(entry.action)}</p>
                  <p className="mt-0.5 text-sm text-slate-500">{changedFieldLabels(entry.changedFields).join(", ") || "Saved with no changes"}</p>
                </div>
                <time dateTime={entry.createdAt ?? undefined} className="mt-0.5 block shrink-0 text-xs text-slate-500">{entry.createdAt ? formatOrderDate(new Date(entry.createdAt)) : "Just now"}</time>
              </div>
            </li>
          ))}
        </ol>}</PagedList>
      )}
    </FormCard>
  );
}
