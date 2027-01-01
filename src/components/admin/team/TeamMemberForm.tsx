"use client";

import {useState, type FormEvent, type ReactNode} from "react";
import {Eye, EyeOff, LoaderCircle} from "lucide-react";
import {AdminFormCard} from "@/components/admin/AdminFormCard";
import {AccessPicker} from "@/components/admin/team/AccessPicker";
import {FieldError, focusRing, FormField, inputClass} from "@/components/store/StoreFormFields";
import {useUnsavedChanges} from "@/hooks/useUnsavedChanges";
import type {AdminPermissions} from "@/types/adminAccess";
import {accessSummary, adminPasswordProblem, makeAdminPassword, samePermissions} from "@/utils/adminTeam";

export interface TeamMemberDraft {
  displayName: string;
  email: string;
  password: string;
  permissions: AdminPermissions;
}

type Errors = Partial<Record<"name" | "email" | "password" | "access", string>>;

interface TeamMemberFormProps {
  initial: Pick<TeamMemberDraft, "displayName" | "email" | "permissions">;
  /** Set for someone without an account yet, who needs an email and a first password. */
  isNew: boolean;
  /** Should throw when saving fails. */
  onSave: (draft: TeamMemberDraft) => Promise<void>;
  side?: ReactNode;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isEmailTaken = (reason: unknown) => (reason as {code?: string} | null)?.code === "functions/already-exists";

export function TeamMemberForm({initial, isNew, onSave, side}: TeamMemberFormProps) {
  const [name, setName] = useState(initial.displayName);
  const [email, setEmail] = useState(initial.email);
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [permissions, setPermissions] = useState(initial.permissions);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const changed = name.trim() !== initial.displayName.trim() || email.trim() !== initial.email || password !== "" || !samePermissions(permissions, initial.permissions);
  useUnsavedChanges(changed && !saving);

  const showProblems = (next: Errors) => {
    setErrors(next);
    const problem = Object.keys(next)[0];
    if (problem) window.requestAnimationFrame(() => {
      const field = document.getElementById(`team-${problem}`);
      field?.focus({preventScroll: true});
      field?.scrollIntoView({block: "center"});
    });
    return Boolean(problem);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const passwordProblem = isNew ? adminPasswordProblem(password) : null;
    setError("");
    if (showProblems({
      ...(name.trim().length < 2 ? {name: "Enter their name."} : {}),
      ...(isNew && !EMAIL.test(email.trim()) ? {email: "Enter a valid email address."} : {}),
      ...(passwordProblem ? {password: passwordProblem} : {}),
      ...(Object.keys(permissions).length === 0 ? {access: "Choose at least one area they can open."} : {}),
    })) return;
    setSaving(true);
    try {
      await onSave({displayName: name.trim(), email: email.trim(), password, permissions});
    } catch (reason) {
      if (isEmailTaken(reason)) showProblems({email: "This email already has a LIA account. Use another one."});
      else setError(reason instanceof Error ? reason.message : "This couldn’t be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={side ? "grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]" : ""}>
      {side && <div className="lg:sticky lg:top-20 lg:order-last">{side}</div>}
      <form noValidate autoComplete="off" onSubmit={(event) => void submit(event)} className="min-w-0 space-y-5">
        <fieldset disabled={saving} className="min-w-0 space-y-5">
          <AdminFormCard title={isNew ? "Who are you adding?" : "Details"}>
            <FormField id="team-name" label="Name" error={errors.name}>
              {(control) => <input {...control} value={name} maxLength={100} autoComplete="off" onChange={(event) => { setName(event.target.value); setErrors({...errors, name: undefined}); }} className={inputClass} />}
            </FormField>
            {isNew && (
              <>
                <FormField id="team-email" label="Email" hint="They sign in with it. It can’t be an email that already has a LIA account." error={errors.email}>
                  {(control) => <input {...control} type="email" value={email} maxLength={254} autoComplete="off" onChange={(event) => { setEmail(event.target.value); setErrors({...errors, email: undefined}); }} className={inputClass} />}
                </FormField>
                <div>
                  <FormField id="team-password" label="First password" hint="At least 12 characters, with uppercase, lowercase and a number. Copy it now, because you won’t see it again. They can change it with “Forgot password” on the sign-in page." error={errors.password}>
                    {(control) => (
                      <span className="relative block">
                        <input {...control} type={shown ? "text" : "password"} value={password} autoComplete="new-password" spellCheck={false} onChange={(event) => { setPassword(event.target.value); setErrors({...errors, password: undefined}); }} className={`${inputClass} pr-12`} />
                        <button type="button" aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)} className={`absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 ${focusRing}`}>
                          {shown ? <EyeOff aria-hidden="true" className="h-4 w-4" /> : <Eye aria-hidden="true" className="h-4 w-4" />}
                        </button>
                      </span>
                    )}
                  </FormField>
                  <button type="button" onClick={() => { setPassword(makeAdminPassword()); setShown(true); setErrors({...errors, password: undefined}); }} className={`mt-3 h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}>Make a strong one</button>
                </div>
              </>
            )}
          </AdminFormCard>

          <section id="team-access" tabIndex={-1} aria-labelledby="team-access-heading" className="rounded-3xl border border-slate-200/80 bg-white p-5 outline-none sm:p-6">
            <h2 id="team-access-heading" className="text-lg font-semibold text-slate-900">What they can open</h2>
            <p className="mt-1 text-sm text-slate-500">View lets them look. Edit also lets them make changes. Every admin can open Notifications, and only the master admin can open Admin users.</p>
            {errors.access && <FieldError id="team-access-message">{errors.access}</FieldError>}
            <div className="mt-5"><AccessPicker value={permissions} onChange={(next) => { setPermissions(next); setErrors({...errors, access: undefined}); }} /></div>
          </section>
        </fieldset>

        {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="submit" disabled={saving || (!isNew && !changed)} className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-50 sm:h-11 ${focusRing}`}>
            {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {isNew ? "Add admin user" : "Save changes"}
          </button>
          <p className="text-sm text-slate-500">{accessSummary(permissions)}.{!isNew && changed ? " They’ll need to sign in again after you save." : ""}</p>
        </div>
      </form>
    </div>
  );
}
