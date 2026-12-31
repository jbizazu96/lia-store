"use client";

import {signInWithEmailAndPassword, signOut, type User} from "firebase/auth";
import {useRouter} from "next/navigation";
import {useEffect, useState} from "react";
import {AuthPage} from "@/components/auth/AuthPage";
import type {AccountType} from "@/components/auth/RoleGuard";
import {LoginForm} from "@/components/login/LoginForm";
import {PasswordResetModal} from "@/components/login/PasswordResetModal";
import {auth} from "@/lib/firebase";
import {wakeFunction} from "@/lib/serverFunctions";
import {appleAuthenticationService} from "@/services/auth/appleAuthenticationService";
import {authEmailService} from "@/services/auth/authEmailService";
import {googleAuthenticationService} from "@/services/auth/googleAuthenticationService";
import {pageAfterSignIn} from "@/services/auth/nextPage";
import {reportClientIssue} from "@/services/monitoring/clientErrorReporter";
import {currentAccountClientService, CurrentAccountClientError} from "@/services/user/currentAccountClientService";

interface WorkspaceLoginProps {
  title: string;
  subtitle: string;
  tagline: string;
  /** Who may sign in here, and what everyone else is told. */
  accountTypes: AccountType[];
  refusal: string;
  /** Said to someone who signed in on the website first. */
  movedNote: string;
  registerLabel?: string;
  /** False for only an email and password. */
  socialSignIn?: boolean;
  /** Runs after signing in, before the first page opens. */
  onSignedIn?: () => Promise<unknown>;
  /** Server functions that signing in uses. They wake up while someone types. Must be stable. */
  wakes?: readonly string[];
}

function errorCode(error: unknown): string {
  return error && typeof error === "object" && "code" in error ? String(error.code) : "";
}

function signInMessage(error: unknown): string {
  const code = errorCode(error);
  if (code.includes("too-many-requests")) return "Too many failed attempts. Please try again later.";
  if (/popup-closed|cancell?ed/.test(code)) return "Sign-in was cancelled.";
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(code)) return "Invalid email or password.";
  return "We couldn't sign you in. Please try again.";
}

/** The sign-in page of the admin, store and driver sites, shown at /login there. */
export function WorkspaceLogin({title, subtitle, tagline, accountTypes, refusal, movedNote, registerLabel, socialSignIn = true, onSignedIn, wakes}: WorkspaceLoginProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    // The address is only known in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (query.has("moved")) setNote(movedNote);
    if (query.get("accountDeletion") === "review") {
      setNote("Your account deletion request is under review. Account access will remain unavailable unless the request is rejected or reinstated.");
    }
  }, [movedNote]);

  useEffect(() => wakes?.forEach((name) => wakeFunction(name, 10 * 60_000)), [wakes]);

  /* Why this person can't come in, or null when they can. */
  const problemWith = async (user: User): Promise<string | null> => {
    if (!user.emailVerified) {
      return authEmailService.requestVerification().then(
        () => "Please verify your email first. A new verification link has been sent.",
        () => "Your email is not verified. We couldn't send another link right now; please try again later.",
      );
    }
    try {
      return accountTypes.includes((await currentAccountClientService.get()).accountType) ? null : refusal;
    } catch (reason) {
      if (!(reason instanceof CurrentAccountClientError)) throw reason;
      if (reason.status === 412) return refusal;
      return reason.status === 403 ? reason.message : "We couldn't load your account right now. Please try again.";
    }
  };

  const enter = async (signIn: () => Promise<{user: User}>) => {
    setLoading(true);
    setError("");
    setNote("");
    try {
      const problem = await problemWith((await signIn()).user);
      if (!problem) {
        await onSignedIn?.();
        router.replace(pageAfterSignIn(window.location, "/"));
        return;
      }
      await signOut(auth);
      setError(problem);
    } catch (reason) {
      reportClientIssue({area: "authentication.workspace_sign_in", message: `${title} sign-in failed`, error: reason, metadata: {code: errorCode(reason)}});
      if (auth.currentUser) await signOut(auth).catch(() => undefined);
      setError(signInMessage(reason));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthPage title={title} subtitle={subtitle} tagline={tagline}>
        <LoginForm
          customers={false}
          registerLabel={registerLabel}
          note={note}
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          loading={loading}
          error={error}
          onLogin={(event) => {
            event.preventDefault();
            void enter(() => signInWithEmailAndPassword(auth, email, password));
          }}
          onGoogleLogin={!socialSignIn ? undefined : () => void enter(() => googleAuthenticationService.signIn())}
          onAppleLogin={!socialSignIn ? undefined : () => void enter(() => appleAuthenticationService.signIn())}
          onForgotPassword={() => setResetting(true)}
        />
      </AuthPage>
      {resetting ? <PasswordResetModal initialEmail={email} onClose={() => setResetting(false)} /> : null}
    </>
  );
}
