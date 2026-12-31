"use client";

import {signInWithEmailAndPassword, signOut, type User} from "firebase/auth";
import {useRouter} from "next/navigation";
import {useState} from "react";
import {AuthPage} from "@/components/auth/AuthPage";
import {LoginForm} from "@/components/login/LoginForm";
import {PasswordResetModal} from "@/components/login/PasswordResetModal";
import {auth} from "@/lib/firebase";
import {appleAuthenticationService} from "@/services/auth/appleAuthenticationService";
import {authEmailService} from "@/services/auth/authEmailService";
import {googleAuthenticationService} from "@/services/auth/googleAuthenticationService";
import {reportClientIssue} from "@/services/monitoring/clientErrorReporter";
import {currentAccountClientService, CurrentAccountClientError} from "@/services/user/currentAccountClientService";

const NOT_ADMIN = "This sign-in is only for LIA administrators. Everyone else signs in at www.liamarketplace.com.";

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

/** The sign-in page of the admin site, shown at /login there. */
export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetting, setResetting] = useState(false);

  /* Why this person can't come in, or null when they can. */
  const refusal = async (user: User): Promise<string | null> => {
    if (!user.emailVerified) {
      return authEmailService.requestVerification().then(
        () => "Please verify your email first. A new verification link has been sent.",
        () => "Your email is not verified. We couldn't send another link right now; please try again later.",
      );
    }
    try {
      return (await currentAccountClientService.get()).accountType === "admin" ? null : NOT_ADMIN;
    } catch (reason) {
      if (!(reason instanceof CurrentAccountClientError)) throw reason;
      if (reason.status === 412) return NOT_ADMIN;
      return reason.status === 403 ? reason.message : "We couldn't load your account right now. Please try again.";
    }
  };

  const enter = async (signIn: () => Promise<{user: User}>) => {
    setLoading(true);
    setError("");
    try {
      const problem = await refusal((await signIn()).user);
      if (!problem) {
        router.replace("/");
        return;
      }
      await signOut(auth);
      setError(problem);
    } catch (reason) {
      reportClientIssue({area: "authentication.admin_sign_in", message: "Admin sign-in failed", error: reason, metadata: {code: errorCode(reason)}});
      if (auth.currentUser) await signOut(auth).catch(() => undefined);
      setError(signInMessage(reason));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthPage title="LIA Admin" subtitle="Sign in to manage LIA" tagline="For LIA administrators.">
        <LoginForm
          adminOnly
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
          onGoogleLogin={() => void enter(() => googleAuthenticationService.signIn())}
          onAppleLogin={() => void enter(() => appleAuthenticationService.signIn())}
          onForgotPassword={() => setResetting(true)}
        />
      </AuthPage>
      {resetting ? <PasswordResetModal initialEmail={email} onClose={() => setResetting(false)} /> : null}
    </>
  );
}
