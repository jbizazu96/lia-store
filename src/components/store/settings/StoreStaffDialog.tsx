"use client";

import {useState, type FormEvent} from "react";
import {StoreDialog} from "@/components/store/StoreDialog";
import {FormField, SwitchField, focusRing, inputClass} from "@/components/store/StoreFormFields";
import {useStoreWording} from "@/hooks/useStoreWording";
import {storeStaffClientService, type StoreStaffPermissions, type StoreStaffUser} from "@/services/store/storeStaffClientService";
import {PasswordField} from "./PasswordField";

interface StoreStaffDialogProps {
  /** Missing when adding someone new. */
  user?: StoreStaffUser;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function StoreStaffDialog({user, onClose, onSaved}: StoreStaffDialogProps) {
  const wording = useStoreWording();
  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const [permissions, setPermissions] = useState<StoreStaffPermissions>(user?.permissions ?? {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const setPermission = (page: "orders" | "products", level: string) => setPermissions((current) => {
    const next = {...current};
    if (level === "read" || level === "write") next[page] = level;
    else delete next[page];
    return next;
  });

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!permissions.orders && !permissions.products) {
      setError("Give access to at least one page.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (user) await storeStaffClientService.update({uid: user.uid, displayName, isActive, permissions});
      else await storeStaffClientService.create({displayName, email, password, permissions});
      onSaved(user ? "Staff access updated." : "Staff account created.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Staff access could not be saved.");
      setSaving(false);
    }
  };

  return (
    <StoreDialog
      title={user ? `Edit ${user.displayName}` : "Add staff"}
      closeOnOutsideTap={false}
      onClose={() => {if (!saving) onClose();}}
      actions={<>
        <button type="button" onClick={onClose} disabled={saving} className={`h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 ${focusRing}`}>Cancel</button>
        <button type="submit" form="staff-form" disabled={saving} className={`h-11 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>{saving ? "Saving…" : user ? "Save changes" : "Create account"}</button>
      </>}
    >
      <form id="staff-form" onSubmit={save} className="mt-4 space-y-5">
        <FormField id="staff-name" label="Name">
          {(control) => <input {...control} required autoComplete="off" value={displayName} onChange={(event) => setDisplayName(event.target.value)} className={inputClass} />}
        </FormField>
        {!user && <>
          <FormField id="staff-email" label="Email">
            {(control) => <input {...control} type="email" required autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />}
          </FormField>
          <PasswordField id="staff-password" label="Temporary password" autoComplete="new-password" hint="At least 12 characters with uppercase, lowercase, a number and a symbol." value={password} onChange={setPassword} />
        </>}
        <div className="grid grid-cols-2 gap-3">
          {(["orders", "products"] as const).map((page) => (
            <FormField key={page} id={`staff-${page}`} label={page === "orders" ? "Orders" : wording.catalog}>
              {(control) => (
                <select {...control} value={permissions[page] ?? "none"} onChange={(event) => setPermission(page, event.target.value)} className={inputClass}>
                  <option value="none">No access</option>
                  <option value="read">View only</option>
                  <option value="write">Can edit</option>
                </select>
              )}
            </FormField>
          ))}
        </div>
        {user && <SwitchField label="Can sign in" description="Turn off to pause access without deleting the account." checked={isActive} onChange={setIsActive} />}
        {error && <p role="alert" className="font-medium text-red-700">{error}</p>}
      </form>
    </StoreDialog>
  );
}
