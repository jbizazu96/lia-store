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
import {ArrowRight, CarFront, CheckCircle, Mail, Phone, ShoppingBag, ShoppingBasket, Store, User, UtensilsCrossed} from "lucide-react";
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
import {LegalReviewModal} from "@/components/legal/LegalReviewModal";
import {getPasswordPolicyError, PASSWORD_POLICY_DESCRIPTION} from "@/utils/passwordPolicy";
import {Capacitor} from "@capacitor/core";
import {BrandedLoader} from "@/components/ui/BrandedLoader";
import {STORE_KIND_CONFIG, type StoreKind} from "@/config/storeKinds";

const TAGLINE = "For shoppers, stores and drivers.";

function SignInLink() {
  return (
    <p className="mt-6 text-center text-sm text-slate-600">
      Already have an account?{" "}
      <a href="/login" className="font-semibold text-orange-700 hover:underline">Sign in</a>
    </p>
  );
}

export default function RegisterPage() {
  const router = useRouter();

  /*
    Step 1: Account Type Selection
  */
  const [step, setStep] = useState<"select" | "business-kind" | "form">("select");
  const [accountType, setAccountType] = useState<RegistrationAccountType | null>(null);
  /* Business accounts choose what they sell before the form. */
  const [storeKind, setStoreKind] = useState<StoreKind | null>(null);
  const [nativeCustomerRegistration, setNativeCustomerRegistration] = useState<boolean | null>(null);

  useEffect(() => {
    const native = Capacitor.isNativePlatform();
    // Resolve the platform after hydration so server and client markup agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNativeCustomerRegistration(native);
    if (native) {
      setAccountType("customer");
      setStep("form");
      return;
    }
    /* Links on the home page already say who is joining. */
    const joiningAs = new URLSearchParams(window.location.search).get("as");
    if (joiningAs === "customer" || joiningAs === "driver") {
      setAccountType(joiningAs);
      setStep("form");
    } else if (joiningAs === "store") {
      setAccountType("store_owner");
      setStep("business-kind");
    }
  }, []);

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
  }, [step]);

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
    if (accountType === "store_owner" && !storeKind) {
      setError("Choose whether your business is a grocery store or a restaurant.");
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

      const selectedAccountType = nativeCustomerRegistration ? "customer" : accountType;
      if (!selectedAccountType) {
        setError("Choose an account type before registering.");
        return;
      }

      await registrationService.register({
        fullName,
        email,
        phone,
        password,
        accountType: selectedAccountType,
        ...(selectedAccountType === "store_owner" && storeKind ? {storeKind} : {}),
        customerTermsAccepted,
        customerPrivacyAcknowledged,
      });

      setSuccess(true);
      setError("");

      setTimeout(() => {
        router.push("/login");
      }, 3000);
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

  if (nativeCustomerRegistration === null) {
    return <BrandedLoader message="Preparing registration" />;
  }

  /*
    Step 1: Account Type Selection Screen
  */
  if (step === "select") {
    return (
      <AuthPage title="Create your account" subtitle="How will you use LIA?" tagline={TAGLINE}>
        <div className="space-y-3">
          <ChoiceCard
            icon={ShoppingBag}
            title="Customer"
            description="Shop local stores and get delivery"
            onClick={() => {
              setAccountType("customer");
              setStep("form");
            }}
          />
          <ChoiceCard
            icon={CarFront}
            title="Driver"
            description="Deliver orders for local stores"
            onClick={() => {
              setAccountType("driver");
              setStep("form");
            }}
          />
          <ChoiceCard
            icon={Store}
            title="Business"
            description="Sell from your grocery store or restaurant"
            onClick={() => {
              setAccountType("store_owner");
              setStep("business-kind");
            }}
          />
        </div>
        <SignInLink />
      </AuthPage>
    );
  }

  /*
    Step 1b: What does the business sell?
  */
  if (step === "business-kind") {
    const options: Array<{kind: StoreKind; icon: typeof Store}> = [
      {kind: "grocery", icon: ShoppingBasket},
      {kind: "restaurant", icon: UtensilsCrossed},
    ];
    return (
      <AuthPage
        title="What do you sell?"
        subtitle="Only LIA Support can change this later."
        tagline={TAGLINE}
        onBack={() => {
          setStoreKind(null);
          setStep("select");
        }}
      >
        <div className="space-y-3">
          {options.map(({kind, icon}) => (
            <ChoiceCard
              key={kind}
              icon={icon}
              title={STORE_KIND_CONFIG[kind].label}
              description={STORE_KIND_CONFIG[kind].signupDescription}
              onClick={() => {
                setStoreKind(kind);
                setStep("form");
              }}
            />
          ))}
        </div>
        <SignInLink />
      </AuthPage>
    );
  }

  /*
    Step 2: Registration Form
  */
  const accountName = accountType === "customer"
    ? "customer"
    : accountType === "driver"
      ? "driver"
      : storeKind === "restaurant" ? "restaurant" : "store";

  return (
    <>
      <AuthPage
        title={`Create your ${accountName} account`}
        subtitle="We’ll email you a link to verify it."
        tagline={TAGLINE}
        backLabel={nativeCustomerRegistration ? "Back to sign in" : "Back"}
        onBack={() => nativeCustomerRegistration ? router.replace("/login") : setStep(accountType === "store_owner" ? "business-kind" : "select")}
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
      </AuthPage>
      {reviewingLegalDocument ? <LegalReviewModal documents={[{key: "customer_terms", title: "Customer Terms", path: "/legal/customer-terms"}, {key: "customer_privacy", title: "Privacy Policy", path: "/legal/privacy"}]} initialKey={reviewingLegalDocument} onReviewed={(key) => { if (key === "customer_terms") setCustomerTermsAccepted(true); if (key === "customer_privacy") setCustomerPrivacyAcknowledged(true); }} onDeclined={(key) => { if (key === "customer_terms") setCustomerTermsAccepted(false); if (key === "customer_privacy") setCustomerPrivacyAcknowledged(false); }} onClose={() => setReviewingLegalDocument(null)}/> : null}
    </>
  );
}
