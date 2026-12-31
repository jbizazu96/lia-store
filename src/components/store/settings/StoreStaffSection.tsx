"use client";

import {useCallback, useEffect, useState} from "react";
import {Pencil, Plus, Trash2, Users} from "lucide-react";
import {PagedList} from "@/components/store/PagedList";
import {FormCard, focusRing} from "@/components/store/StoreFormFields";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useStoreWording} from "@/hooks/useStoreWording";
import {storeStaffClientService, type StoreStaffUser} from "@/services/store/storeStaffClientService";
import {SettingsLoadError, SettingsLoading} from "./SettingsStates";
import {StoreStaffDialog} from "./StoreStaffDialog";

const iconButton = `flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors ${focusRing}`;

export function StoreStaffSection() {
  const wording = useStoreWording();
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const [users, setUsers] = useState<StoreStaffUser[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [editing, setEditing] = useState<StoreStaffUser | "new" | null>(null);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      setUsers((await storeStaffClientService.list()).users);
    } catch (reason) {
      setLoadError(reason instanceof Error ? reason.message : "Staff accounts could not be loaded.");
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      setUsers(storeStaffClientService.last()?.users ?? null);
      void load();
    });
  }, [load]);

  const accessLabel = (user: StoreStaffUser) => (["orders", "products"] as const)
    .filter((page) => user.permissions[page])
    .map((page) => `${page === "orders" ? "Orders" : wording.catalog}: ${user.permissions[page] === "write" ? "can edit" : "view only"}`)
    .join(" · ") || "No access";

  const remove = async (user: StoreStaffUser) => {
    if (!await confirm({title: "Delete staff account?", message: `${user.displayName} will immediately lose access. This cannot be undone.`, confirmLabel: "Delete account", cancelLabel: "Keep account", destructive: true})) return;
    setActionError("");
    try {
      await storeStaffClientService.remove(user.uid);
      showSuccess("Staff account deleted.");
      await load();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Staff account could not be deleted.");
    }
  };

  const addButton = <button type="button" onClick={() => setEditing("new")} className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 ${focusRing}`}><Plus aria-hidden="true" className="h-4 w-4" /> Add staff</button>;

  return (
    <FormCard title="People with access" description={`Staff can only open Orders and ${wording.catalog}. Money, contracts and settings stay with you.`}>
      {actionError && <p role="alert" className="text-sm font-medium text-red-700">{actionError}</p>}
      {loadError ? <SettingsLoadError message={loadError} onRetry={() => void load()} /> : !users ? <SettingsLoading label="Loading staff accounts" rows={2} /> : users.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl bg-slate-50 px-6 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Users aria-hidden="true" className="h-6 w-6" /></span>
          <p className="mt-4 text-sm font-semibold text-slate-900">No staff yet</p>
          <p className="mb-5 mt-1 text-sm text-slate-500">Give an employee their own sign-in.</p>
          {addButton}
        </div>
      ) : (
        <>
          <PagedList label="Staff pages" items={users}>{(pageUsers) => <ul className="divide-y divide-slate-100">
            {pageUsers.map((user) => (
              <li key={user.uid} className="flex items-center gap-3 py-4 first:pt-0">
                <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-sm font-semibold text-orange-700">{user.displayName.charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">{user.displayName}{!user.isActive && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">Paused</span>}</p>
                  <p className="truncate text-sm text-slate-500">{user.email}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{accessLabel(user)}</p>
                </div>
                <div className="flex shrink-0">
                  <button type="button" aria-label={`Edit ${user.displayName}`} onClick={() => setEditing(user)} className={`${iconButton} hover:bg-slate-100`}><Pencil aria-hidden="true" className="h-4 w-4" /></button>
                  <button type="button" aria-label={`Delete ${user.displayName}`} onClick={() => void remove(user)} className={`${iconButton} hover:bg-red-50 hover:text-red-600`}><Trash2 aria-hidden="true" className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
          </ul>}</PagedList>
          {addButton}
        </>
      )}
      {editing && (
        <StoreStaffDialog
          user={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            showSuccess(message);
            void load();
          }}
        />
      )}
    </FormCard>
  );
}
