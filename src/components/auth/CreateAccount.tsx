"use client";

/*
  React hooks.
*/
import {useEffect, useState} from "react";

/*
  Next.js navigation.
*/
import {useRouter} from "next/navigation";
import {formatPhoneNumber} from "@/utils/phone";
import {ArrowRight, CheckCircle, Mail, Phone, ShoppingBasket, User, UtensilsCrossed, type LucideIcon} from "lucide-react";
import {AuthError, AuthField, AuthPasswordField, AuthSubmitButton} from "@/components/auth/AuthFields";
import {AuthPage} from "@/components/auth/AuthPage";
import {ChoiceCard} from "@/components/auth/ChoiceCard";

/*
  Registration service.
*/
import {
  registrationService,
  type RegistrationAccountType,
} from "@/services/user/registrationService";
import {openSignIn, rememberSignInSite} from "@/services/auth/signInSite";
import {LegalReviewModal} from "@/components/legal/LegalReviewModal";
import {getPasswordPolicyError, PASSWORD_POLICY_DESCRIPTION} from "@/utils/passwordPolicy";
import {DRIVE_LINK, OPEN_STORE_LINK} from "@/config/sites";
import {STORE_KIND_CONFIG, type StoreKind} from "@/config/storeKinds";

const TAGLINES: Record<RegistrationAccountType, string> = {
  customer: "Groceries and meals from stores near you.",
  driver: "Deliver orders for local stores.",
  store_owner: "For grocery stores and restaurants on LIA.",
};

function SignInLink() {
  return (
    <p className="mt-6 text-center text-sm text-slate-600">
      Already have an account?{" "}
      <a href="/login" className="font-semibold text-orange-700 hover:underline">Sign in</a>
    </p>
  );
}

/** The page to create one kind of account. Stores first say what they sell. */
export function CreateAccount({accountType}: {accountType: RegistrationAccountType}) {
  const router = useRouter();
  const isStore = accountType === "store_owner";
  const [storeKind, setStoreKind] = useState<StoreKind | null>(null);
  const tagline = TAGLINES[accountType];

  /*
    Form fields.
  */
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [customerTermsAccepted, setCustomerTermsAccepted] = useState(false);
  const [customerPrivacyAcknowledged, setCustomerPrivacyAcknowledged] = useState(false);
  const [reviewingLegalDocument, setReviewingLegalDocument] = useState<"customer_terms" | "customer_privacy" | null>(null);

  /*
    UI state.
  */
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  /* Each step starts at its top, even when the last one was scrolled. */
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [storeKind]);

  function handlePhoneChange(e: React.ChangeEvent<HTMLInputElement>) {
    const formatted = formatPhoneNumber(e.target.value);
    setPhone(formatted);
  }

  function isValidEmail(email: string) {
    return email.trim().includes("@");
  }

  function validateForm() {
    if (!fullName.trim()) {
      setError("Full name is required");
      return false;
    }
    if (!email.trim()) {
      setError("Email is required");
      return false;
    }
    if (!isValidEmail(email)) {
      setError("Please enter a valid email address with @");
      return false;
    }
    if (!phone.trim()) {
      setError("Phone number is required");
      return false;
    }
    if (phone.replace(/\D/g, "").length < 10) {
      setError("Please enter a complete phone number");
      return false;
    }
    if (!password) {
      setError("Password is required");
      return false;
    }
    const passwordPolicyError = getPasswordPolicyError(password);
    if (passwordPolicyError) {
      setError(passwordPolicyError);
      return false;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return false;
    }
    if (accountType === "customer" && (!customerTermsAccepted || !customerPrivacyAcknowledged)) {
      setError("Review the Customer Terms and Privacy Policy to continue.");
      return false;
    }
    return true;
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess(false);

      await registrationService.register({
        fullName,
        email,
        phone,
        password,
        accountType,
        ...(accountType === "store_owner" && storeKind ? {storeKind} : {}),
        customerTermsAccepted,
        customerPrivacyAcknowledged,
      });

      setSuccess(true);
      setError("");
      rememberSignInSite();

      setTimeout(() => openSignIn(router), 3000);
    } catch (err: unknown) {
      console.error(err);
      if (err instanceof Error) {
        if (err.message.includes("email-already-in-use")) {
          setError("This email is already registered. Please login instead.");
        } else {
          setError("Unable to create account. Please try again.");
        }
      } else {
        setError("Unable to create account. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  /*
    What does the business sell?
  */
  if (isStore && !storeKind) {
    const options: Array<{kind: StoreKind; icon: LucideIcon}> = [
      {kind: "grocery", icon: ShoppingBasket},
      {kind: "restaurant", icon: UtensilsCrossed},
    ];
    return (
      <AuthPage
        title="What do you sell?"
        subtitle="Only LIA Support can change this later."
        tagline={tagline}
      >
        <div className="space-y-3">
          {options.map(({kind, icon}) => (
            <ChoiceCard
              key={kind}
              icon={icon}
              title={STORE_KIND_CONFIG[kind].label}
              description={STORE_KIND_CONFIG[kind].signupDescription}
              onClick={() => setStoreKind(kind)}
            />
          ))}
        </div>
        <SignInLink />
      </AuthPage>
    );
  }

  /*
    The form
  */
  const accountName = !isStore ? accountType : storeKind === "restaurant" ? "restaurant" : "store";

  return (
    <>
      <AuthPage
        title={`Create your ${accountName} account`}
        subtitle="We’ll email you a link to verify it."
        tagline={tagline}
        onBack={isStore ? () => setStoreKind(null) : undefined}
      >
        <form onSubmit={handleRegister} noValidate className="space-y-5">
          <AuthField label="Full name" icon={User} type="text" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" required disabled={success} />
          <AuthField label="Email" icon={Mail} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required disabled={success} />
          <AuthField label="Phone number" icon={Phone} type="tel" autoComplete="tel-national" inputMode="numeric" maxLength={18} value={phone} onChange={handlePhoneChange} placeholder="(000) 000 - 0000" required disabled={success} />
          <AuthPasswordField label="Password" hint={PASSWORD_POLICY_DESCRIPTION} autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8+ characters" required disabled={success} />
          <AuthPasswordField label="Confirm password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Type it again" required disabled={success} />

          {accountType === "customer" && (
            <label className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              <input
                type="checkbox"
                checked={customerTermsAccepted && customerPrivacyAcknowledged}
                onChange={(event) => {
                  setCustomerTermsAccepted(event.target.checked);
                  setCustomerPrivacyAcknowledged(event.target.checked);
                }}
                disabled={success}
                className="mt-0.5 h-5 w-5 shrink-0 accent-orange-600"
              />
              <span>
                I agree to the{" "}
                <button type="button" onClick={(event) => { event.preventDefault(); setReviewingLegalDocument("customer_terms"); }} className="font-semibold text-orange-700 underline underline-offset-2">LIA Terms of Service</button>
                {" "}and acknowledge that I have read the{" "}
                <button type="button" onClick={(event) => { event.preventDefault(); setReviewingLegalDocument("customer_privacy"); }} className="font-semibold text-orange-700 underline underline-offset-2">LIA Privacy Policy</button>.
              </span>
            </label>
          )}

          {/* Messages sit beside the button so they are in view after it is tapped. */}
          {error && !success && <AuthError message={error} />}
          {success && (
            <div role="status" className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4">
              <CheckCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
              <div>
                <p className="font-semibold text-green-800">Check your email</p>
                <p className="mt-1 text-sm text-green-800">Open the link we sent to verify your account. Taking you to sign in…</p>
              </div>
            </div>
          )}

          <AuthSubmitButton loading={loading} loadingLabel="Creating account" disabled={success}>
            {success ? <>Account created <CheckCircle aria-hidden="true" className="h-4 w-4" /></> : <>Create account <ArrowRight aria-hidden="true" className="h-4 w-4" /></>}
          </AuthSubmitButton>
        </form>
        <SignInLink />
        {accountType === "customer" ? (
          <p className="mt-3 text-center text-sm text-slate-600">
            <a href={OPEN_STORE_LINK} className="font-semibold text-orange-700 hover:underline">Open a store</a>
            {" "}or{" "}
            <a href={DRIVE_LINK} className="font-semibold text-orange-700 hover:underline">drive with LIA</a>
          </p>
        ) : null}
      </AuthPage>
      {reviewingLegalDocument ? <LegalReviewModal documents={[{key: "customer_terms", title: "Customer Terms", path: "/legal/customer-terms"}, {key: "customer_privacy", title: "Privacy Policy", path: "/legal/privacy"}]} initialKey={reviewingLegalDocument} onReviewed={(key) => { if (key === "customer_terms") setCustomerTermsAccepted(true); if (key === "customer_privacy") setCustomerPrivacyAcknowledged(true); }} onDeclined={(key) => { if (key === "customer_terms") setCustomerTermsAccepted(false); if (key === "customer_privacy") setCustomerPrivacyAcknowledged(false); }} onClose={() => setReviewingLegalDocument(null)}/> : null}
    </>
  );
}
