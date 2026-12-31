"use client";

/*
  Login form component.
*/

import {ArrowRight, Mail} from "lucide-react";
import {useState} from "react";
import {AuthError, AuthField, AuthPasswordField, AuthSubmitButton} from "@/components/auth/AuthFields";
import {LegalReviewModal} from "@/components/legal/LegalReviewModal";
import {focusRing} from "@/components/store/StoreFormFields";

const socialClass = `flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 ${focusRing}`;

interface LoginFormProps {
  email: string;
  setEmail: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  loading: boolean;
  error: string;
  onLogin: (e: React.FormEvent) => void;
  /** Left out where only an email and password are accepted. */
  onGoogleLogin?: () => void;
  onAppleLogin?: () => void;
  onForgotPassword: () => void;
  /** False on the admin, store and driver sites, which have no customer terms. */
  customers?: boolean;
  /** The words of the link to create an account there, if one can be created. */
  registerLabel?: string;
  /** Something to know before signing in that isn't an error. */
  note?: string;
}

export function LoginForm({
  email,
  setEmail,
  password,
  setPassword,
  loading,
  error,
  onLogin,
  onGoogleLogin,
  onAppleLogin,
  onForgotPassword,
  customers = true,
  registerLabel,
  note,
}: LoginFormProps) {
  const [reviewingLegalDocument, setReviewingLegalDocument] = useState<"customer_terms" | "customer_privacy" | null>(null);
  return (
    <>
      {note && !error && <p role="status" className="mb-5 rounded-xl bg-orange-50 px-4 py-3 text-sm leading-6 text-slate-700">{note}</p>}
      {error && <div className="mb-5"><AuthError message={error} /></div>}

      <form onSubmit={onLogin} className="space-y-5">
        <AuthField
          label="Email"
          icon={Mail}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
        />
        <AuthPasswordField
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required
          action={
            <button
              type="button"
              onClick={onForgotPassword}
              className={`-my-2 rounded-lg py-2 text-sm font-medium text-orange-700 hover:underline ${focusRing}`}
            >
              Forgot password?
            </button>
          }
        />
        <AuthSubmitButton loading={loading} loadingLabel="Signing in">
          Sign in <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </AuthSubmitButton>
      </form>

      {onGoogleLogin && onAppleLogin ? <>
      {/* Divider */}
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="bg-white px-3 text-sm text-slate-500">or continue with</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
        type="button"
        onClick={onGoogleLogin}
        disabled={loading}
        aria-label="Continue with Google"
        className={socialClass}
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        Google
        </button>

        <button
        type="button"
        onClick={onAppleLogin}
        disabled={loading}
        aria-label="Continue with Apple"
        className={socialClass}
      >
        <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.79 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.1ZM12.03 7.25C11.88 5.02 13.69 3.18 15.77 3c.29 2.58-2.34 4.5-3.74 4.25Z" />
        </svg>
        Apple
        </button>
      </div>
      </> : null}

      {customers ? <>
      <p className="mt-6 text-center text-sm text-slate-600">
        Don&apos;t have an account?{" "}
        <a
          href="/register"
          className="font-semibold text-orange-700 hover:underline"
        >
          Create one
        </a>
      </p>
      <p className="mt-2 text-center text-sm text-slate-600">
        Work with LIA?{" "}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- another site, which Link can't open */}
        <a href="/store" className="font-semibold text-orange-700 hover:underline">Store sign-in</a>
        {" "}or{" "}
        <a href="/driver" className="font-semibold text-orange-700 hover:underline">driver sign-in</a>
      </p>
      <p className="mt-3 text-center text-xs leading-5 text-slate-500">Customer accounts must agree to the <button type="button" onClick={() => setReviewingLegalDocument("customer_terms")} className="font-semibold text-orange-700 underline underline-offset-2">Customer Terms</button> and acknowledge the <button type="button" onClick={() => setReviewingLegalDocument("customer_privacy")} className="font-semibold text-orange-700 underline underline-offset-2">Privacy Policy</button> once per required version.</p>
      </> : registerLabel ? (
        <p className="mt-6 text-center text-sm text-slate-600">
          New here? <a href="/register" className="font-semibold text-orange-700 hover:underline">{registerLabel}</a>
        </p>
      ) : null}
      {reviewingLegalDocument ? <LegalReviewModal documents={[{key: "customer_terms", title: "Customer Terms", path: "/legal/customer-terms"}, {key: "customer_privacy", title: "Privacy Policy", path: "/legal/privacy"}]} initialKey={reviewingLegalDocument} decisionRequired={false} onClose={() => setReviewingLegalDocument(null)}/> : null}
    </>
  );
}
