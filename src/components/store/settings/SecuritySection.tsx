"use client";

import {useState, type FormEvent} from "react";
import {EmailAuthProvider, reauthenticateWithCredential, updatePassword} from "firebase/auth";
import {FormCard, focusRing} from "@/components/store/StoreFormFields";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {auth} from "@/lib/firebase";
import {PasswordField} from "./PasswordField";

const EMPTY_FORM = {current: "", next: "", repeat: ""};
const PROVIDER_NAMES: Record<string, string> = {"google.com": "Google", "apple.com": "Apple"};

function passwordErrorMessage(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  if (code === "auth/wrong-password" || code === "auth/invalid-credential") return "Your current password is not correct.";
  if (code === "auth/too-many-requests") return "Too many attempts. Wait a few minutes and try again.";
  if (code === "auth/requires-recent-login") return "Sign out, sign in again, then change your password.";
  return "Your password could not be changed. Please try again.";
}

export function SecuritySection() {
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const providers = auth.currentUser?.providerData.map((provider) => provider.providerId) ?? [];
  const hasPassword = providers.includes("password");
  const providerNames = providers.map((id) => PROVIDER_NAMES[id] ?? id).join(", ") || "your sign-in provider";

  const close = () => {
    setOpen(false);
    setForm(EMPTY_FORM);
    setError("");
  };

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    setError("");

    if (form.next.length < 12 || !/[a-z]/.test(form.next) || !/[A-Z]/.test(form.next) || !/\d/.test(form.next)) {
      setError("Use at least 12 characters with uppercase, lowercase, and a number.");
      return;
    }
    if (form.next !== form.repeat) {
      setError("The new passwords do not match.");
      return;
    }

    const confirmed = await confirm({
      title: "Change password?",
      message: "You will use the new password the next time you sign in.",
      confirmLabel: "Change password",
      cancelLabel: "Keep editing",
    });
    if (!confirmed) return;

    const user = auth.currentUser;
    if (!user?.email) {
      setError("You are signed out. Sign in and try again.");
      return;
    }

    try {
      setSaving(true);
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, form.current));
      await updatePassword(user, form.next);
      close();
      showSuccess("Password changed.");
    } catch (reason) {
      console.error("Password update error:", reason);
      setError(passwordErrorMessage(reason));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <FormCard title="Password" description={hasPassword ? "Use a password you don’t use anywhere else." : `You sign in with ${providerNames}, so there is no LIA password to change.`}>
        {hasPassword && !open && <button type="button" onClick={() => setOpen(true)} className={`h-11 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 ${focusRing}`}>Change password</button>}
        {open && (
          <form onSubmit={changePassword} className="space-y-5 sm:max-w-md">
            <PasswordField id="current-password" label="Current password" autoComplete="current-password" value={form.current} onChange={(current) => setForm({...form, current})} />
            <PasswordField id="new-password" label="New password" autoComplete="new-password" hint="At least 12 characters with uppercase, lowercase, and a number." value={form.next} onChange={(next) => setForm({...form, next})} />
            <PasswordField id="repeat-password" label="Repeat new password" autoComplete="new-password" value={form.repeat} onChange={(repeat) => setForm({...form, repeat})} />
            {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
            <div className="flex gap-3">
              <button type="button" onClick={close} disabled={saving} className={`h-11 flex-1 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:flex-none ${focusRing}`}>Cancel</button>
              <button type="submit" disabled={saving} className={`h-11 flex-1 whitespace-nowrap rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60 sm:flex-none ${focusRing}`}>{saving ? "Changing…" : "Change password"}</button>
            </div>
          </form>
        )}
      </FormCard>

      <FormCard title="Sign-in">
        <dl className="flex items-center justify-between gap-4 text-sm">
          <dt className="text-slate-500">You sign in with</dt>
          <dd className="font-medium text-slate-900">{providers.map((id) => id === "password" ? "Email and password" : PROVIDER_NAMES[id] ?? id).join(", ") || "Unknown"}</dd>
        </dl>
      </FormCard>
    </div>
  );
}
