"use client";

import {useState} from "react";
import {LoaderCircle} from "lucide-react";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {resolveStoreKind, STORE_KIND_CONFIG, STORE_KINDS, type StoreKind} from "@/config/storeKinds";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminStoreApplicationDetail} from "@/types/adminWorkspace";

interface StoreKindCardProps {
  store: AdminStoreApplicationDetail;
  writable: boolean;
  onSaved: () => Promise<void>;
}

/** Only administrators can change what a store sells. The change and its reason are kept in the audit log. */
export function StoreKindCard({store, writable, onSaved}: StoreKindCardProps) {
  const {showSuccess} = useSuccessToast();
  const current = resolveStoreKind(store.storeKind);
  const choices = STORE_KINDS.filter((kind) => kind !== current);
  const [open, setOpen] = useState(false);
  const [next, setNext] = useState<StoreKind>(choices[0]);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (reason.trim().length < 5) {
      setError("Write a short reason first.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await adminWorkspaceClientService.setStoreKind(store.id, next, reason.trim());
      showSuccess("Kind of store changed.");
      await onSaved();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The change could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="kind-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="kind-heading" className="text-base font-semibold text-slate-900">Kind of store</h2>
          <p className="mt-0.5 text-sm text-slate-600">{STORE_KIND_CONFIG[current].label}</p>
        </div>
        {writable && !open && <button type="button" onClick={() => setOpen(true)} className={`h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}>Change</button>}
      </div>
      {open && (
        <div className="mt-5 max-w-lg space-y-4 border-t border-slate-100 pt-5">
          <label className="block text-sm font-medium text-slate-700">
            Change to
            <select value={next} disabled={saving} onChange={(event) => setNext(event.target.value as StoreKind)} className={`${inputClass} mt-1.5`}>
              {choices.map((kind) => <option key={kind} value={kind}>{STORE_KIND_CONFIG[kind].label}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Reason
            <textarea rows={2} maxLength={500} value={reason} disabled={saving} placeholder="For example: chose the wrong one at sign-up" onChange={(event) => setReason(event.target.value)} className={`${inputClass} mt-1.5 !h-auto py-3 font-normal`} />
            <span className="mt-1 block text-xs font-normal text-slate-500">Only administrators see this.</span>
          </label>
          <p className="text-sm text-slate-500">This changes what the store must upload and how its items work. The owner may need to update their business type in settings.</p>
          {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
          <div className="flex gap-3">
            <button type="button" disabled={saving} onClick={() => { setOpen(false); setReason(""); setError(""); }} className={`h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}>Cancel</button>
            <button type="button" disabled={saving} onClick={() => void save()} className={`inline-flex h-11 items-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>
              {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Save change
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
