"use client";

/*
  Password reset modal component.
*/

import {useId, useState, type FormEvent} from "react";
import {ArrowRight, KeyRound, Mail, MailCheck} from "lucide-react";
import {AuthError, AuthField, AuthSubmitButton} from "@/components/auth/AuthFields";
import {StoreDialog} from "@/components/store/StoreDialog";
import {focusRing} from "@/components/store/StoreFormFields";
import {authEmailService} from "@/services/auth/authEmailService";
import {rememberSignInSite} from "@/services/auth/signInSite";

interface PasswordResetModalProps {
  /** What was already typed on the sign-in form. */
  initialEmail: string;
  onClose: () => void;
}

export function PasswordResetModal({initialEmail, onClose}: PasswordResetModalProps) {
  const formId = useId();
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");

  const handlePasswordReset = async (event: FormEvent) => {
    event.preventDefault();
    const address = email.trim();

    try {
      setLoading(true);
      setError("");
      await authEmailService.requestPasswordReset(address);
      rememberSignInSite();
      setSentTo(address);
    } catch (err: unknown) {
      console.error("Reset error:", err);
      const code = err && typeof err === "object" && "code" in err ? String(err.code) : "";
      setError(
        code.includes("resource-exhausted")
          ? "Too many reset requests were made. Please wait before trying again."
          : "Unable to request a reset email. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (sentTo) {
    return (
      <StoreDialog
        title="Check your email"
        icon={<MailCheck aria-hidden="true" className="h-5 w-5" />}
        onClose={onClose}
        actions={
          <button type="button" autoFocus onClick={onClose} className={`h-12 w-full rounded-xl bg-orange-600 font-semibold text-white transition-colors hover:bg-orange-700 ${focusRing}`}>
            Back to sign in
          </button>
        }
      >
        <p role="status">
          If <span className="break-words font-semibold text-slate-900">{sentTo}</span> has a LIA account, we’ll send it a link to choose a new password. If you don’t see it, check your spam folder.
        </p>
      </StoreDialog>
    );
  }

  return (
    <StoreDialog
      title="Forgot your password?"
      icon={<KeyRound aria-hidden="true" className="h-5 w-5" />}
      onClose={onClose}
      closeOnOutsideTap={false}
      actions={
        <>
          <button type="button" onClick={onClose} className={`h-12 w-full rounded-xl border border-slate-300 bg-white font-semibold text-slate-700 transition-colors hover:bg-slate-50 ${focusRing}`}>
            Cancel
          </button>
          <AuthSubmitButton form={formId} loading={loading} loadingLabel="Sending link">
            Send link <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </AuthSubmitButton>
        </>
      }
    >
      <p>Enter your email and we’ll send you a link to choose a new one.</p>
      <form id={formId} onSubmit={handlePasswordReset} className="mt-5 space-y-4">
        <AuthField
          label="Email"
          icon={Mail}
          type="email"
          autoComplete="email"
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          required
        />
        {error && <AuthError message={error} />}
      </form>
    </StoreDialog>
  );
}
