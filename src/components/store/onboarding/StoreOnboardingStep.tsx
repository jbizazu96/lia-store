"use client";
/* eslint-disable react-hooks/set-state-in-effect -- the server draft intentionally hydrates all step-specific form drafts */

/*
  Shared Store Onboarding Step.

  Each onboarding route supplies a step name to this component. It keeps the
  form state, checks required fields, and delegates all Firestore and Storage
  work to the onboarding service. The steps themselves only show fields.
*/
import {useEffect, useRef, useState} from "react";
import {ArrowRight, ExternalLink, RefreshCw, Send, TriangleAlert, UserRound} from "lucide-react";
import {useRouter, useSearchParams} from "next/navigation";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import {RoleGuard} from "@/components/auth/RoleGuard";
import {BrandedLoader} from "@/components/ui/BrandedLoader";
import {STORE_KIND_CONFIG, normalizePrepTimeMinutes, type StoreKindConfig} from "@/config/storeKinds";
import {useStoreOnboarding} from "@/hooks/useStoreOnboarding";
import {customerLogoutService} from "@/services/auth/customerLogoutService";
import {isStripeConnectClientError, stripeConnectClientService} from "@/services/payment/stripeConnectClientService";
import {storeOnboardingService} from "@/services/store/storeOnboardingService";
import type {StoreScheduleDay} from "@/types/store";
import {DEFAULT_STORE_SCHEDULE, ONBOARDING_STEPS, type StoreOnboardingStep} from "@/types/storeOnboarding";
import {agreementStepErrors, ownerStepErrors, storeStepErrors, type BusinessForm, type OnboardingErrors, type OnboardingPhotoKey, type OwnerForm, type StoreForm} from "@/utils/storeOnboardingChecks";
import {AgreementStep} from "./AgreementStep";
import {OnboardingFrame} from "./OnboardingFrame";
import {OwnerStep} from "./OwnerStep";
import {PayoutStep} from "./PayoutStep";
import {StatusPage, statusPrimaryButton} from "./StatusPage";
import {StepActions} from "./StepActions";
import {StoreStep} from "./StoreStep";
import type {OnboardingPhoto} from "./onboardingPhotos";

/* Title and helper text for each step, worded for the store kind. */
function stepMetaFor({businessNoun}: StoreKindConfig): Partial<Record<StoreOnboardingStep, {title: string; subtitle: string}>> {
  return {
    owner: {title: "First, tell us about you", subtitle: `Who owns the ${businessNoun}, and its legal details.`},
    "store-information": {title: `Now, your ${businessNoun}`, subtitle: "What customers will see, some photos, and your hours."},
    agreement: {title: "Review your agreement", subtitle: "What you and LIA promise each other."},
    stripe: {title: "Last step: get paid", subtitle: "Set up payouts, then send us your application."},
  };
}

export function StoreOnboardingStep({step}: {step: StoreOnboardingStep}) {
  return <RoleGuard allowedAccountTypes={["store_owner"]}><ProtectedRoute><StoreOnboardingStepContent step={step} /></ProtectedRoute></RoleGuard>;
}

function StoreOnboardingStepContent({step}: {step: StoreOnboardingStep}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {user, draft, loading, error, refresh} = useStoreOnboarding();
  const fieldsRef = useRef<HTMLDivElement>(null);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  /* Nothing is marked in red until the owner tries to continue. */
  const [attempted, setAttempted] = useState(false);

  const [owner, setOwner] = useState<OwnerForm>({firstName: "", lastName: "", email: "", phone: "", address: "", city: "", state: "", zip: ""});
  const [business, setBusiness] = useState<BusinessForm>({businessType: "", registeredName: "", ein: "", businessStructure: ""});
  const [store, setStore] = useState<StoreForm>({name: "", email: "", phone: "", description: "", websiteUrl: "", address: "", city: "", state: "", zip: "", cuisineType: "", defaultPrepTimeMinutes: ""});
  const [schedule, setSchedule] = useState<StoreScheduleDay[]>(DEFAULT_STORE_SCHEDULE);
  const [contactPrefilled, setContactPrefilled] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [representativeName, setRepresentativeName] = useState("");
  const [stripeStatus, setStripeStatus] = useState(draft?.stripeAccountStatus);

  /* Chosen on this page and not yet uploaded. */
  const [files, setFiles] = useState<Partial<Record<OnboardingPhotoKey, File>>>({});
  const [previews, setPreviews] = useState<Partial<Record<OnboardingPhotoKey, string>>>({});
  /* Uploads already accepted by the server while their optimized copy is still processing. */
  const [uploaded, setUploaded] = useState<Partial<Record<OnboardingPhotoKey, boolean>>>({});

  /*
    Fill the forms from the first draft only. Later background refreshes
    update image previews and Stripe status without overwriting typing.
  */
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!draft || hydratedRef.current) return;
    hydratedRef.current = true;
    const {firstName, lastName, email, phone, address, city, state, zip} = draft.owner;
    setOwner({firstName, lastName, email, phone, address, city, state, zip});
    const prefillContact = !draft.email && !draft.phone && Boolean(email || phone);
    setContactPrefilled(prefillContact);
    setStore({
      name: draft.name,
      email: draft.email || (prefillContact ? email : ""),
      phone: draft.phone || (prefillContact ? phone : ""),
      description: draft.description,
      websiteUrl: draft.websiteUrl ?? "",
      address: draft.address,
      city: draft.city,
      state: draft.state,
      zip: draft.zip,
      cuisineType: draft.cuisineType ?? "",
      defaultPrepTimeMinutes: draft.defaultPrepTimeMinutes ? String(draft.defaultPrepTimeMinutes) : "",
    });
    setBusiness({businessType: draft.businessType, registeredName: draft.registeredName, ein: draft.ein, businessStructure: draft.businessStructure});
    setSchedule(draft.schedule);
    setAgreed(draft.merchantAgreementAcceptance?.accepted === true);
    setRepresentativeName(draft.merchantAgreementAcceptance?.representativeName ?? "");
  }, [draft]);

  useEffect(() => { if (draft) setStripeStatus(draft.stripeAccountStatus); }, [draft]);

  useEffect(() => {
    if (step !== "stripe" || searchParams.get("stripe") !== "return" || !draft?.storeId) return;
    void stripeConnectClientService.getAccountStatus(draft.storeId)
      .then((result) => setStripeStatus(result.account?.onboardingStatus))
      .catch(() => setMessage("We couldn’t refresh Stripe yet. Please try again."));
  }, [draft?.storeId, searchParams, step]);

  if (loading) return <BrandedLoader message="Loading your application" />;
  if (!user) return (
    <StatusPage icon={UserRound} title="Sign in to continue" message="You’ve been signed out. Your saved answers are still here." actions={
      <button type="button" onClick={() => router.replace("/login")} className={statusPrimaryButton}>Go to sign in</button>
    } />
  );
  if (!draft) return (
    <StatusPage icon={TriangleAlert} tone="problem" title="We couldn’t open your application" message={error ?? "Your store application is temporarily unavailable."} actions={
      <button type="button" onClick={() => void refresh()} className={statusPrimaryButton}><RefreshCw aria-hidden="true" className="h-4 w-4" /> Try again</button>
    } />
  );

  const kind = STORE_KIND_CONFIG[draft.storeKind ?? "grocery"] ?? STORE_KIND_CONFIG.grocery;
  const noun = kind.businessNoun;
  const meta = stepMetaFor(kind)[step] ?? {title: "Set up your store", subtitle: ""};
  const required = draft.applicationPolicy?.requiredDocuments;
  const stripeRequired = draft.applicationPolicy?.requireStripeAccount ?? true;
  const ownerName = `${draft.owner.firstName} ${draft.owner.lastName}`.trim();
  const index = Math.max(0, ONBOARDING_STEPS.indexOf(step));
  const next = ONBOARDING_STEPS[index + 1];
  const back = ONBOARDING_STEPS[index - 1];
  const navigate = (destination: StoreOnboardingStep) => router.push(storeOnboardingService.pathFor(destination));

  const photo = (key: OnboardingPhotoKey, savedUrl: string | undefined, isRequired: boolean): OnboardingPhoto => ({
    preview: previews[key] || savedUrl,
    added: Boolean(files[key] || savedUrl || uploaded[key]),
    required: isRequired,
  });
  const photos: Record<OnboardingPhotoKey, OnboardingPhoto> = {
    photo: photo("photo", draft.owner.photoIdUrl, required?.ownerPhotoId ?? true),
    logo: photo("logo", draft.logoUrl, required?.logo ?? true),
    banner: photo("banner", draft.bannerUrl, required?.banner ?? false),
    front: photo("front", draft.storeFrontUrl, required?.storeFront ?? true),
    inside: photo("inside", draft.storeInsideUrl, required?.storeInside ?? true),
    permit: photo("permit", draft.foodPermitUrl, kind.requiresFoodPermit && (required?.foodPermit ?? true)),
  };
  const isMissing = (key: OnboardingPhotoKey) => photos[key].required && !photos[key].added;
  const storePhotoKeys: OnboardingPhotoKey[] = ["logo", "banner", "front", "inside", "permit"];

  const problems: OnboardingErrors =
    step === "owner" ? ownerStepErrors(owner, business, isMissing("photo"))
      : step === "store-information" ? storeStepErrors(store, schedule, kind, storePhotoKeys.filter(isMissing))
        : step === "agreement" ? agreementStepErrors(agreed, representativeName, ownerName)
          : {};
  const errors = attempted ? problems : {};

  const onPhoto = (key: OnboardingPhotoKey, file: File) => {
    setFiles((current) => ({...current, [key]: file}));
    setPreviews((current) => ({...current, [key]: URL.createObjectURL(file)}));
  };
  /* These files are saved, so another try does not upload them again. */
  const markUploaded = (...keys: OnboardingPhotoKey[]) => {
    const sent = keys.filter((key) => files[key]);
    setUploaded((current) => ({...current, ...Object.fromEntries(sent.map((key) => [key, true]))}));
    setFiles((current) => ({...current, ...Object.fromEntries(sent.map((key) => [key, undefined]))}));
  };

  const showFirstProblem = () => {
    /* Wait for the messages to appear before looking for the first one. */
    window.setTimeout(() => {
      const first = fieldsRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"], #schedule-error');
      first?.scrollIntoView({block: "center"});
      first?.focus({preventScroll: true});
    });
  };

  const save = async () => {
    if (Object.keys(problems).length > 0) {
      setMessage(null);
      setAttempted(true);
      showFirstProblem();
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      if (step === "owner") {
        await storeOnboardingService.saveOwner(user.uid, owner, files.photo ?? null);
        markUploaded("photo");
        /* Legal details are saved now; store photos follow on the next page. */
        await storeOnboardingService.saveBusinessInformation(user.uid, {...business, storeFront: null, storeInside: null, foodPermit: null, photosRequired: false});
      }
      if (step === "store-information") {
        await storeOnboardingService.saveStoreInformation(user.uid, {
          ...store,
          defaultPrepTimeMinutes: kind.usesPrepTime ? normalizePrepTimeMinutes(store.defaultPrepTimeMinutes) : null,
          cuisineType: kind.usesPrepTime ? store.cuisineType : "",
          logo: files.logo ?? null,
          banner: files.banner ?? null,
        });
        markUploaded("logo", "banner");
        await storeOnboardingService.saveBusinessInformation(user.uid, {
          ...business,
          storeFront: files.front ?? null,
          storeInside: files.inside ?? null,
          foodPermit: kind.requiresFoodPermit ? files.permit ?? null : null,
          photosRequired: true,
        });
        markUploaded("front", "inside", "permit");
        await storeOnboardingService.saveSchedule(user.uid, schedule);
      }
      if (step === "agreement") await storeOnboardingService.acceptMerchantAgreement(user.uid, representativeName);
      if (next) navigate(next);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Unable to save this step.");
      setBusy(false);
    }
  };

  const connectStripe = async () => {
    if (!draft.storeId) return;
    setBusy(true);
    setMessage(null);
    try {
      await stripeConnectClientService.createOrRetrieveAccount(draft.storeId);
      const result = await stripeConnectClientService.createOnboardingLink(draft.storeId, "onboarding");
      window.location.assign(result.onboarding.url);
    } catch (cause) {
      setMessage(isStripeConnectClientError(cause) ? cause.message : "Stripe onboarding could not be started.");
      setBusy(false);
    }
  };

  const submitApplication = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await storeOnboardingService.complete(user.uid);
      router.replace("/pending-approval");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Unable to submit the store application.");
      setBusy(false);
    }
  };

  const signOut = async () => {
    await customerLogoutService.logout();
    router.replace("/login");
  };

  const canSubmit = !stripeRequired || stripeStatus === "complete" || stripeStatus === "pending_verification";
  const action = step !== "stripe"
    ? {run: save, busyLabel: "Saving…", label: <>{step === "agreement" ? "Accept and continue" : "Save and continue"} <ArrowRight aria-hidden="true" className="h-4 w-4" /></>}
    : canSubmit
      ? {run: submitApplication, busyLabel: "Sending…", label: <>Send application <Send aria-hidden="true" className="h-4 w-4" /></>}
      : {run: connectStripe, busyLabel: "Opening Stripe…", label: <>{stripeStatus && stripeStatus !== "not_started" ? "Continue with Stripe" : "Set up with Stripe"} <ExternalLink aria-hidden="true" className="h-4 w-4" /></>};

  return (
    <OnboardingFrame step={step} title={meta.title} subtitle={meta.subtitle} noun={noun} onOpenStep={navigate} onSignOut={() => void signOut()}>
      <div ref={fieldsRef} className="space-y-5">
        {step === "owner" && (
          <OwnerStep
            kind={kind} owner={owner} business={business} errors={errors} photos={photos} onPhoto={onPhoto}
            onOwner={(values) => setOwner((current) => ({...current, ...values}))}
            onBusiness={(values) => setBusiness((current) => ({...current, ...values}))}
          />
        )}
        {step === "store-information" && (
          <StoreStep
            kind={kind} store={store} schedule={schedule} contactPrefilled={contactPrefilled} errors={errors} photos={photos} onPhoto={onPhoto}
            onStore={(values) => setStore((current) => ({...current, ...values}))}
            onSchedule={setSchedule}
          />
        )}
        {step === "agreement" && (
          <AgreementStep agreed={agreed} representativeName={representativeName} ownerName={ownerName} errors={errors} onAgreed={setAgreed} onRepresentativeName={setRepresentativeName} />
        )}
        {step === "stripe" && <PayoutStep status={stripeStatus} required={stripeRequired} />}

        <StepActions missingCount={Object.keys(errors).length} error={message ?? error} busy={busy} busyLabel={action.busyLabel} onBack={back ? () => navigate(back) : undefined} onNext={() => void action.run()}>
          {action.label}
        </StepActions>
      </div>
    </OnboardingFrame>
  );
}
