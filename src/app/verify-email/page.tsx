"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import {openSignIn} from "@/services/auth/signInSite";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import { CheckCircle, XCircle, Loader2, Mail } from "lucide-react";

/*
  Firebase Authentication.
*/
import {
  applyActionCode,
  checkActionCode,
} from "firebase/auth";

import {httpsCallable} from "@/lib/serverFunctions";
import {
  auth,
  functions,
} from "@/lib/firebase";
import { authEmailService } from "@/services/auth/authEmailService";

type FailureReason = "missing" | "expired" | "used" | "disabled" | "unavailable";

const failureMessages: Record<FailureReason, string> = {
  missing: "This page was opened without a verification code.",
  expired: "This verification link has expired.",
  used: "This verification link has already been used or is no longer valid. If you already verified your email, you can sign in.",
  disabled: "This account has been disabled. Contact LIA support for help.",
  unavailable: "We couldn't verify your email right now. Check your connection and try again.",
};

function errorCode(error: unknown): string {
  return error && typeof error === "object" && "code" in error ? String(error.code) : "";
}

function failureReason(error: unknown): FailureReason {
  const code = errorCode(error);
  if (code === "auth/expired-action-code") return "expired";
  if (code === "auth/invalid-action-code") return "used";
  if (code === "auth/user-disabled") return "disabled";
  return "unavailable";
}

// Inner component that uses useSearchParams
function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oobCode = searchParams.get("oobCode");
  const [verifying, setVerifying] = useState(true);
  const [success, setSuccess] = useState(false);
  const [failure, setFailure] = useState<FailureReason | null>(null);
  const [attempt, setAttempt] = useState(0);

  /*
    A verification code works only once. Without this guard a second effect
    run (React development mode, or a re-render) would spend the code again
    and replace a successful result with "invalid link".
  */
  const handledAttemptRef = useRef<string | null>(null);

  useEffect(() => {
    const attemptKey = `${oobCode ?? ""}:${attempt}`;
    if (handledAttemptRef.current === attemptKey) return;
    handledAttemptRef.current = attemptKey;

    async function verifyEmail() {
      if (!oobCode) {
        setFailure("missing");
        setVerifying(false);
        return;
      }

      try {
        // Step 1: Confirm the code is still valid.
        await checkActionCode(auth, oobCode);

        // Step 2: Apply the verification (this updates Firebase Auth).
        await applyActionCode(auth, oobCode);

        // Step 3: Synchronize only the authenticated account through the
        // callable. A verification link commonly opens without a session, so
        // login also performs this safe synchronization.
        const currentUser = auth.currentUser;
        if (currentUser) {
          await currentUser.reload().catch(() => undefined);
          await httpsCallable(functions, "syncEmailVerification")().catch(() => undefined);
        }

        setSuccess(true);
        setVerifying(false);

        // Redirect to login after 3 seconds
        setTimeout(() => {
          openSignIn(router);
        }, 3000);
      } catch (err) {
        console.warn("Verification link could not be used:", errorCode(err) || err);

        /*
          Email security scanners often open links before the person does,
          which uses the code. If this browser is signed in to an account that
          is already verified, there is nothing left to do.
        */
        const currentUser = auth.currentUser;
        if (currentUser) {
          await currentUser.reload().catch(() => undefined);
          if (auth.currentUser?.emailVerified) {
            setSuccess(true);
            setVerifying(false);
            setTimeout(() => openSignIn(router), 3000);
            return;
          }
        }

        setFailure(failureReason(err));
        setVerifying(false);
      }
    }

    void verifyEmail();
  }, [oobCode, attempt, router]);

  const retry = () => {
    setFailure(null);
    setVerifying(true);
    setAttempt((value) => value + 1);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 text-center"
    >
      <div className="flex justify-center mb-6">
        <div className="relative w-20 h-20">
          <Image
            src="/logo.png"
            alt="LIA"
            fill
            sizes="80px"
            className="object-contain"
          />
        </div>
      </div>

      {verifying ? (
        <>
          <Loader2 className="w-16 h-16 text-orange-500 animate-spin mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800">Verifying Email</h2>
          <p className="text-gray-500 mt-2">Please wait while we verify your email...</p>
        </>
      ) : success ? (
        <>
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800">Email Verified! 🎉</h2>
          <p className="text-gray-600 mt-2">Your email has been successfully verified.</p>
          <p className="text-gray-500 text-sm mt-4">Redirecting to login...</p>
        </>
      ) : (
        <>
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800">Verification Failed</h2>
          <p className="text-red-600 mt-2">{failureMessages[failure ?? "unavailable"]}</p>

          {failure === "unavailable" && (
            <button
              type="button"
              onClick={retry}
              className="mt-5 w-full px-6 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition"
            >
              Try again
            </button>
          )}

          {failure !== "disabled" && <ResendVerificationForm />}

          <button
            type="button"
            onClick={() => openSignIn(router)}
            className="mt-4 w-full px-6 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition"
          >
            Back to Login
          </button>
        </>
      )}
    </motion.div>
  );
}

/*
  Sends a fresh verification link. A signed-in, unverified session uses its
  own account; otherwise the person enters their email address. The server
  replies the same way whether or not the address has an account.
*/
function ResendVerificationForm() {
  const signedInEmail = auth.currentUser && !auth.currentUser.emailVerified
    ? auth.currentUser.email ?? ""
    : "";
  const [email, setEmail] = useState(signedInEmail);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed.includes("@")) {
      setError("Enter the email address you signed up with.");
      return;
    }
    setSending(true);
    setError("");
    try {
      if (auth.currentUser && !auth.currentUser.emailVerified &&
        auth.currentUser.email?.toLowerCase() === trimmed.toLowerCase()) {
        await authEmailService.requestVerification();
      } else {
        await authEmailService.requestVerificationByAddress(trimmed);
      }
      setSent(true);
    } catch (cause) {
      const code = errorCode(cause);
      setError(
        code.includes("resource-exhausted")
          ? "Too many verification emails were requested. Please use the most recent email we sent, or wait an hour and try again."
          : "We couldn't send a new link right now. Please try again in a few minutes."
      );
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-left">
        <p className="font-semibold text-green-800">Check your email</p>
        <p className="mt-1 text-sm text-green-700">
          If an account with that address still needs verification, a new link is on its way. Open only the newest email, and check your spam or junk folder too.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={send} noValidate className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-4 text-left">
      <p className="font-semibold text-gray-800">Get a new verification link</p>
      <label className="mt-3 block text-sm font-medium text-gray-700" htmlFor="resend-email">Email address</label>
      <div className="relative mt-1">
        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          id="resend-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
          placeholder="you@example.com"
        />
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={sending}
        className="mt-3 w-full px-6 py-2.5 bg-gradient-to-r from-green-600 to-green-700 text-white font-semibold rounded-xl hover:shadow-lg transition disabled:opacity-50"
      >
        {sending ? "Sending…" : "Send new link"}
      </button>
    </form>
  );
}

// Loading component for Suspense fallback
function VerifyEmailLoading() {
  return (
    <div className="flex items-center justify-center">
      <Loader2 className="w-12 h-12 text-orange-500 animate-spin" />
    </div>
  );
}

// Main page with Suspense boundary
export default function VerifyEmailPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-orange-50 to-green-50">
      <Suspense fallback={<VerifyEmailLoading />}>
        <VerifyEmailContent />
      </Suspense>
    </main>
  );
}
