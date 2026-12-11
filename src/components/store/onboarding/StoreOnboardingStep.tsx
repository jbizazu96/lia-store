"use client";
/* eslint-disable @next/next/no-img-element -- private onboarding upload previews use temporary URLs */
/* eslint-disable react-hooks/set-state-in-effect -- the server draft intentionally hydrates all step-specific form drafts */

/*
  Shared Store Onboarding Step.

  Each onboarding route supplies a step name to this component. The
  component renders the correct form, validates its required fields,
  and delegates all Firestore and Storage work to the onboarding service.
*/
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, CheckCircle2, Camera, Upload, AlertTriangle, RefreshCw, FileText } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandedLoader } from "@/components/ui/BrandedLoader";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { useStoreOnboarding } from "@/hooks/useStoreOnboarding";
import { storeOnboardingService } from "@/services/store/storeOnboardingService";
import { getStoreScheduleValidationError } from "@/services/store/storeScheduleValidation";
import { formatPhoneNumber } from "@/utils/phone";
import { isStripeConnectClientError, stripeConnectClientService } from "@/services/payment/stripeConnectClientService";
import { DEFAULT_STORE_SCHEDULE, ONBOARDING_STEPS, type StoreOnboardingStep } from "@/types/storeOnboarding";
import type { StoreScheduleDay } from "@/types/store";
import {UsStateSelect} from "@/components/ui/UsStateSelect";
import {AddressAutocompleteInput} from "@/components/ui/AddressAutocompleteInput";
import { MAX_PREP_TIME_MINUTES, MIN_PREP_TIME_MINUTES, STORE_KIND_CONFIG, normalizePrepTimeMinutes, type StoreKindConfig } from "@/config/storeKinds";

/* "store" -> "Store", "restaurant" -> "Restaurant". */
const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/*
  Title and helper text for each onboarding step, worded for the store kind.
*/
function stepMetaFor(kind: StoreKindConfig): Partial<Record<StoreOnboardingStep, { title: string; subtitle: string }>> {
  const noun = kind.businessNoun;
  return {
    owner: { title: "About you and your business", subtitle: `Who owns this ${noun}, and the legal details Stripe and LIA need.` },
    "store-information": { title: `Your ${noun}`, subtitle: `What customers see, a few photos, and your opening hours.` },
    agreement: { title: "Merchant agreement", subtitle: "Review and electronically acknowledge your agreement before setting up payouts." },
    stripe: { title: "Set up payouts", subtitle: "Stripe securely collects banking and identity details for payouts." },
  };
}

const agreementAcknowledgments = [
  "I have read and understood the LIA Merchant Agreement.",
  "I have authority to enter into this Agreement for the Merchant.",
  "I agree to comply with LIA’s product-quality and food-safety standards.",
  "I understand LIA may issue refunds and recover Merchant-responsible amounts.",
  "I understand serious or repeated violations may result in suspension or termination.",
  "I agree to protect LIA customers by providing safe, fresh, accurately represented, and acceptable-quality products.",
] as const;
/*
  Reusable text input used throughout the onboarding forms.
*/
const Input = ({ label, required, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; required?: boolean }) => <label className="block text-sm font-medium text-gray-700">{label}{required && " *"}<input {...props} className="mt-1 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" /></label>;

const StateSelect = ({label, value, onChange}: {label: string; value: string; onChange: (value: string) => void}) => <label className="block text-sm font-medium text-gray-700">{label} *<UsStateSelect required value={value} onChange={onChange} className="mt-1 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" /></label>;

/*
  Format a United States EIN as 00-0000000 while preserving only its nine
  digits. The EIN is optional, so validation remains Stripe's responsibility.
*/
function formatEin(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 9);

  return digits.length <= 2
    ? digits
    : `${digits.slice(0, 2)}-${digits.slice(2)}`;
}

/*
  One image-upload surface with a mobile-friendly choice between taking
  a photo and selecting an existing image. Files are uploaded only after
  the user saves the current onboarding step.
*/
function ImageUpload({ label, required, preview, onSelect, contain = false }: { label: string; required?: boolean; preview?: string; onSelect: (file: File | null) => void; contain?: boolean }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const choose = (file: File | null) => { onSelect(file); setPickerOpen(false); };
  return <div><p className="mb-2 text-sm font-medium text-gray-700">{label}{required && " *"}</p><button type="button" onClick={() => setPickerOpen(true)} className="relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 text-center transition hover:border-orange-500">{preview ? <img src={preview} alt={`${label} preview`} className={`h-full w-full ${contain ? "object-contain p-2" : "object-cover"}`} /> : <><Upload className="mb-2 h-7 w-7 text-gray-400" /><span className="text-xs font-medium text-gray-600">Tap to add {label.toLowerCase()}</span><span className="mt-1 text-[10px] text-gray-400">Take a photo or upload one</span></>}</button>{pickerOpen ? <div className="fixed inset-0 z-50 flex items-end bg-black/40 p-4 sm:items-center sm:justify-center"><div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl"><h3 className="text-lg font-bold text-gray-900">Add {label}</h3><p className="mt-1 text-sm text-gray-500">Choose how you want to add this image.</p><div className="mt-5 grid grid-cols-2 gap-3"><label className="flex cursor-pointer flex-col items-center rounded-2xl border border-gray-200 p-4 hover:bg-orange-50"><Camera className="mb-2 h-7 w-7 text-orange-600" /><span className="text-sm font-semibold">Take photo</span><input hidden type="file" accept="image/*" capture="environment" onChange={(e) => choose(e.target.files?.[0] ?? null)} /></label><label className="flex cursor-pointer flex-col items-center rounded-2xl border border-gray-200 p-4 hover:bg-orange-50"><Upload className="mb-2 h-7 w-7 text-orange-600" /><span className="text-sm font-semibold">Upload image</span><input hidden type="file" accept="image/*" onChange={(e) => choose(e.target.files?.[0] ?? null)} /></label></div><button type="button" onClick={() => setPickerOpen(false)} className="mt-4 w-full rounded-xl py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100">Cancel</button></div></div> : null}</div>;
}

export function StoreOnboardingStep({ step }: { step: StoreOnboardingStep }) {
  return <RoleGuard allowedAccountTypes={["store_owner"]}><ProtectedRoute><StoreOnboardingStepContent step={step} /></ProtectedRoute></RoleGuard>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="space-y-4"><h2 className="border-b border-gray-100 pb-2 text-base font-bold text-gray-900">{title}</h2>{children}</section>;
}

function StoreOnboardingStepContent({ step }: { step: StoreOnboardingStep }) {
  const router = useRouter(); const searchParams = useSearchParams(); const { user, draft, loading, error, refresh } = useStoreOnboarding();
  const [saving, setSaving] = useState(false); const [message, setMessage] = useState<string | null>(null);
  const [owner, setOwner] = useState({ firstName: "", lastName: "", email: "", phone: "", address: "", city: "", state: "", zip: "" }); const [photo, setPhoto] = useState<File | null>(null); const [photoPreview, setPhotoPreview] = useState("");
  const [store, setStore] = useState({ name: "", email: "", phone: "", description: "", address: "", city: "", state: "", zip: "", cuisineType: "", defaultPrepTimeMinutes: "" }); const [logo, setLogo] = useState<File | null>(null); const [banner, setBanner] = useState<File | null>(null); const [logoPreview, setLogoPreview] = useState(""); const [bannerPreview, setBannerPreview] = useState("");
  const [contactPrefilled, setContactPrefilled] = useState(false);
  const [business, setBusiness] = useState({ businessType: "", registeredName: "", ein: "", businessStructure: "" }); const [storeFront, setStoreFront] = useState<File | null>(null); const [storeInside, setStoreInside] = useState<File | null>(null); const [storeFrontPreview, setStoreFrontPreview] = useState(""); const [storeInsidePreview, setStoreInsidePreview] = useState(""); const [foodPermit, setFoodPermit] = useState<File | null>(null); const [foodPermitPreview, setFoodPermitPreview] = useState(""); const [schedule, setSchedule] = useState<StoreScheduleDay[]>(DEFAULT_STORE_SCHEDULE);
  /* Uploads already accepted by the server while their optimized copy is still processing. */
  const [uploaded, setUploaded] = useState<Record<string, boolean>>({});
  const [agreed, setAgreed] = useState(false);
  const [representativeName, setRepresentativeName] = useState("");
  const [stripeStatus, setStripeStatus] = useState(draft?.stripeAccountStatus); const [connecting, setConnecting] = useState(false);
  /*
    Fill the forms from the first draft only. Later background refreshes
    update image previews and Stripe status without overwriting typing.
  */
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!draft || hydratedRef.current) return;
    hydratedRef.current = true;
    setOwner({ firstName: draft.owner.firstName, lastName: draft.owner.lastName, email: draft.owner.email, phone: draft.owner.phone, address: draft.owner.address, city: draft.owner.city, state: draft.owner.state, zip: draft.owner.zip });
    const prefillContact = !draft.email && !draft.phone && Boolean(draft.owner.email || draft.owner.phone);
    setContactPrefilled(prefillContact);
    setStore({ name: draft.name, email: draft.email || (prefillContact ? draft.owner.email : ""), phone: draft.phone || (prefillContact ? draft.owner.phone : ""), description: draft.description, address: draft.address, city: draft.city, state: draft.state, zip: draft.zip, cuisineType: draft.cuisineType ?? "", defaultPrepTimeMinutes: draft.defaultPrepTimeMinutes ? String(draft.defaultPrepTimeMinutes) : "" });
    setBusiness({ businessType: draft.businessType, registeredName: draft.registeredName, ein: draft.ein, businessStructure: draft.businessStructure });
    setSchedule(draft.schedule);
    setAgreed(draft.merchantAgreementAcceptance?.accepted === true);
    setRepresentativeName(draft.merchantAgreementAcceptance?.representativeName ?? "");
  }, [draft]);
  useEffect(() => { if (draft) setStripeStatus(draft.stripeAccountStatus); }, [draft]);
  useEffect(() => { if (step !== "stripe" || searchParams.get("stripe") !== "return" || !draft?.storeId) return; void stripeConnectClientService.getAccountStatus(draft.storeId).then((result) => setStripeStatus(result.account?.onboardingStatus)).catch(() => setMessage("We couldn't refresh Stripe yet. Please try again.")); }, [draft?.storeId, searchParams, step]);
  if (loading) return <BrandedLoader message="Loading store onboarding" />;
  if (!user) return <div className="flex min-h-[60vh] items-center justify-center p-6"><div className="w-full max-w-md rounded-2xl border border-orange-100 bg-white p-8 text-center shadow-sm"><AlertTriangle className="mx-auto h-10 w-10 text-orange-500" /><h1 className="mt-4 text-xl font-bold text-gray-900">Sign in to continue</h1><p className="mt-2 text-sm text-gray-600">Your store onboarding session is no longer available.</p><button type="button" onClick={() => router.replace("/login")} className="mt-5 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white">Go to sign in</button></div></div>;
  if (!draft) return <div className="flex min-h-[60vh] items-center justify-center p-6"><div className="w-full max-w-md rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm"><AlertTriangle className="mx-auto h-10 w-10 text-red-500" /><h1 className="mt-4 text-xl font-bold text-gray-900">Onboarding could not be loaded</h1><p className="mt-2 text-sm text-gray-600">{error ?? "Your store application is temporarily unavailable."}</p><button type="button" onClick={() => void refresh()} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white"><RefreshCw className="h-4 w-4" />Retry</button></div></div>;
  const policy = draft.applicationPolicy;
  const kind = STORE_KIND_CONFIG[draft.storeKind ?? "grocery"] ?? STORE_KIND_CONFIG.grocery;
  const noun = kind.businessNoun;
  const Noun = capitalize(noun);
  const meta = stepMetaFor(kind)[step] ?? { title: "Store onboarding", subtitle: "" };
  const foodPermitRequired = kind.requiresFoodPermit && (policy?.requiredDocuments.foodPermit ?? true);
  const prepTimeMinutes = normalizePrepTimeMinutes(store.defaultPrepTimeMinutes);
  const restaurantInformationComplete = !kind.usesPrepTime || Boolean(store.cuisineType && prepTimeMinutes !== null);
  const ownerPhotoRequired = policy?.requiredDocuments.ownerPhotoId ?? true;
  const logoRequired = policy?.requiredDocuments.logo ?? true;
  const bannerRequired = policy?.requiredDocuments.banner ?? false;
  const storeFrontRequired = policy?.requiredDocuments.storeFront ?? true;
  const storeInsideRequired = policy?.requiredDocuments.storeInside ?? true;
  const stripeRequired = policy?.requireStripeAccount ?? true;
  const index = Math.max(0, ONBOARDING_STEPS.indexOf(step)); const next = ONBOARDING_STEPS[index + 1]; const back = ONBOARDING_STEPS[index - 1];
  const navigate = (destination: StoreOnboardingStep) => router.push(storeOnboardingService.pathFor(destination));
  const scheduleValidationError = getStoreScheduleValidationError(schedule);
  const has = (file: File | null, savedUrl: string | undefined, key: string) => Boolean(file || savedUrl || uploaded[key]);
  const ownerName = `${draft.owner.firstName} ${draft.owner.lastName}`.trim();
  const save = async () => {
    setSaving(true); setMessage(null);
    try {
      if (step === "owner") {
        await storeOnboardingService.saveOwner(user.uid, owner, photo);
        if (photo) { setUploaded((current) => ({ ...current, photo: true })); setPhoto(null); }
        /* Legal details are saved now; store photos follow on the next page. */
        await storeOnboardingService.saveBusinessInformation(user.uid, { ...business, storeFront: null, storeInside: null, foodPermit: null, photosRequired: false });
      }
      if (step === "store-information") {
        await storeOnboardingService.saveStoreInformation(user.uid, { ...store, defaultPrepTimeMinutes: kind.usesPrepTime ? prepTimeMinutes : null, cuisineType: kind.usesPrepTime ? store.cuisineType : "", logo, banner });
        setUploaded((current) => ({ ...current, ...(logo ? { logo: true } : {}), ...(banner ? { banner: true } : {}) })); setLogo(null); setBanner(null);
        await storeOnboardingService.saveBusinessInformation(user.uid, { ...business, storeFront, storeInside, foodPermit: kind.requiresFoodPermit ? foodPermit : null, photosRequired: true });
        setUploaded((current) => ({ ...current, ...(storeFront ? { front: true } : {}), ...(storeInside ? { inside: true } : {}), ...(foodPermit ? { permit: true } : {}) })); setStoreFront(null); setStoreInside(null); setFoodPermit(null);
        await storeOnboardingService.saveSchedule(user.uid, schedule);
      }
      if (step === "agreement") await storeOnboardingService.acceptMerchantAgreement(user.uid, representativeName);
      if (next) navigate(next);
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : "Unable to save this step."); setSaving(false); }
  };
  const connectStripe = async () => { if (!draft.storeId) return; setConnecting(true); setMessage(null); try { await stripeConnectClientService.createOrRetrieveAccount(draft.storeId); const result = await stripeConnectClientService.createOnboardingLink(draft.storeId, "onboarding"); window.location.assign(result.onboarding.url); } catch (cause) { setMessage(isStripeConnectClientError(cause) ? cause.message : "Stripe onboarding could not be started."); setConnecting(false); } };
  const canFinishStripe = !stripeRequired || stripeStatus === "complete" || stripeStatus === "pending_verification";
  const returnedFromStripe = searchParams.get("stripe") === "return";
  const selectImage = (file: File | null, setFile: (value: File | null) => void, setPreview: (value: string) => void) => { setFile(file); setPreview(file ? URL.createObjectURL(file) : ""); };
  /*
    Keep the button's disabled state explainable: everything still needed on
    this page is listed above the button.
  */
  const missingRequirements =
    step === "owner"
      ? [
          !owner.firstName.trim() && "first name",
          !owner.lastName.trim() && "last name",
          !owner.email.trim() && "email",
          owner.phone.replace(/\D/g, "").length < 10 && "valid phone number",
          !owner.address.trim() && "home address",
          !owner.city.trim() && "city",
          !owner.state.trim() && "state",
          !owner.zip.trim() && "ZIP code",
          ownerPhotoRequired && !has(photo, draft.owner.photoIdUrl, "photo") && "photo ID",
          !business.businessType && "business type",
          !business.registeredName.trim() && "registered business name",
          !business.businessStructure && "business structure",
        ]
      : step === "store-information"
        ? [
            !store.name.trim() && `${noun} name`,
            !store.email.trim() && `${noun} email`,
            store.phone.replace(/\D/g, "").length < 10 && `valid ${noun} phone number`,
            !store.description.trim() && `${noun} description`,
            !store.address.trim() && `${noun} address`,
            !store.city.trim() && "city",
            !store.state.trim() && "state",
            !store.zip.trim() && "ZIP code",
            kind.usesPrepTime && !store.cuisineType && "type of food",
            kind.usesPrepTime && prepTimeMinutes === null && `usual preparation time (${MIN_PREP_TIME_MINUTES}–${MAX_PREP_TIME_MINUTES} minutes)`,
            logoRequired && !has(logo, draft.logoUrl, "logo") && `${noun} logo`,
            bannerRequired && !has(banner, draft.bannerUrl, "banner") && `${noun} banner`,
            storeFrontRequired && !has(storeFront, draft.storeFrontUrl, "front") && `${noun} front photo`,
            storeInsideRequired && !has(storeInside, draft.storeInsideUrl, "inside") && `inside ${noun} photo`,
            foodPermitRequired && !has(foodPermit, draft.foodPermitUrl, "permit") && "food service or health permit",
            scheduleValidationError,
          ]
        : step === "agreement"
          ? [
              !agreed && "agreement checkbox",
              representativeName.trim().toLocaleLowerCase() !== ownerName.toLocaleLowerCase() && "authorized representative's full name",
            ]
          : [];

  const missingLabels = missingRequirements.filter(
    (value): value is string => Boolean(value)
  );
  const canSave = step !== "stripe" && missingLabels.length === 0 && (step !== "store-information" || restaurantInformationComplete);
  const businessStructureSelect = <label className="block text-sm font-medium text-gray-700">Business structure *<select value={business.businessStructure} onChange={(e) => setBusiness({ ...business, businessStructure: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5"><option value="">Select structure</option><option value="sole_proprietorship">Sole proprietorship</option><option value="dba">DBA</option><option value="llc">LLC</option><option value="partnership">Partnership</option><option value="corporation">Corporation</option></select></label>;

  return <main className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-green-50 px-4 py-8"><section className="mx-auto max-w-2xl rounded-3xl bg-white p-6 shadow-xl sm:p-8"><div className="mb-8 flex items-center gap-3"><div className="relative h-12 w-12 overflow-hidden rounded-2xl bg-white shadow-sm"><Image src="/icon/icon-512.png" alt="LIA" fill sizes="48px" className="object-contain p-1" priority /></div><div><p className="text-xs font-semibold uppercase tracking-wide text-orange-600">LIA · Step {index + 1} of {ONBOARDING_STEPS.length}</p><h1 className="text-2xl font-bold text-gray-900">{meta.title}</h1><p className="mt-1 text-sm text-gray-500">{meta.subtitle}</p></div></div><div className="mb-8 flex gap-1">{ONBOARDING_STEPS.map((item, itemIndex) => <div key={item} className={`h-1.5 flex-1 rounded-full ${itemIndex <= index ? "bg-orange-500" : "bg-gray-100"}`} />)}</div>{error || message ? <p className="mb-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{message ?? error}</p> : null}
  {step === "owner" && <div className="space-y-8">
    <div className="rounded-2xl border border-green-100 bg-green-50 p-4 text-sm text-green-900"><p className="font-semibold">About 10 minutes. Have these ready:</p><ul className="mt-2 list-disc space-y-1 pl-5"><li>A photo of your ID</li><li>Your {noun} logo, and photos of the front and inside of your {noun}</li>{kind.requiresFoodPermit && <li>A photo of your food service or health permit</li>}<li>Your registered business name and EIN, if you have one</li><li>Bank details for payouts (entered securely with Stripe)</li></ul><p className="mt-2 text-xs text-green-800">Your progress is saved after each page, so you can stop and come back.</p></div>
    <Section title="About you"><div className="grid gap-4 sm:grid-cols-2"><Input label="First name" required value={owner.firstName} onChange={(e) => setOwner({ ...owner, firstName: e.target.value })} /><Input label="Last name" required value={owner.lastName} onChange={(e) => setOwner({ ...owner, lastName: e.target.value })} /><Input label="Email" required type="email" value={owner.email} onChange={(e) => setOwner({ ...owner, email: e.target.value })} /><Input label="Phone number" required value={owner.phone} onChange={(e) => setOwner({ ...owner, phone: formatPhoneNumber(e.target.value) })} /><div className="sm:col-span-2"><AddressAutocompleteInput label="Home address" required value={owner.address} onChange={(address) => setOwner({ ...owner, address })} onSelect={(parts) => setOwner({ ...owner, ...parts })} /></div><Input label="City" required value={owner.city} onChange={(e) => setOwner({ ...owner, city: e.target.value })} /><StateSelect label="State" value={owner.state} onChange={(state) => setOwner({ ...owner, state })} /><Input label="ZIP code" required value={owner.zip} onChange={(e) => setOwner({ ...owner, zip: e.target.value })} /><ImageUpload label="Photo ID" required={ownerPhotoRequired} preview={photoPreview || draft.owner.photoIdUrl} contain onSelect={(file) => selectImage(file, setPhoto, setPhotoPreview)} /></div></Section>
    <Section title="Your business (legal details)"><div className="grid gap-4"><label className="text-sm font-medium text-gray-700">Business type *<select value={business.businessType} onChange={(e) => setBusiness({ ...business, businessType: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5"><option value="">Select business type</option>{kind.businessTypes.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label><Input label="Registered business name" required value={business.registeredName} onChange={(e) => setBusiness({ ...business, registeredName: e.target.value })} /><div className="grid gap-4 sm:grid-cols-2"><Input label="EIN (optional)" inputMode="numeric" maxLength={10} placeholder="00-0000000" value={business.ein} onChange={(e) => setBusiness({ ...business, ein: formatEin(e.target.value) })} />{businessStructureSelect}</div><p className="text-xs text-gray-500">LIA passes these details to Stripe so you don&apos;t have to type them again when setting up payouts.</p></div></Section>
  </div>}
  {step === "store-information" && <div className="space-y-8">
    <Section title="What customers see"><div className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><Input label={`${Noun} name`} required value={store.name} onChange={(e) => setStore({ ...store, name: e.target.value })} /></div><Input label={`${Noun} email`} required type="email" value={store.email} onChange={(e) => setStore({ ...store, email: e.target.value })} /><Input label={`${Noun} phone number`} required value={store.phone} onChange={(e) => setStore({ ...store, phone: formatPhoneNumber(e.target.value) })} />{contactPrefilled && <p className="sm:col-span-2 -mt-2 text-xs text-gray-500">Filled in from your own contact details. Change them if your {noun} uses a different email or phone.</p>}<label className="sm:col-span-2 block text-sm font-medium text-gray-700">{Noun} description *<textarea value={store.description} onChange={(e) => setStore({ ...store, description: e.target.value })} className="mt-1 min-h-24 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 outline-none focus:border-orange-500" /></label>{kind.usesPrepTime && <><label className="block text-sm font-medium text-gray-700">Type of food *<select value={store.cuisineType} onChange={(e) => setStore({ ...store, cuisineType: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5"><option value="">Select type of food</option>{kind.cuisineTypes.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label><label className="block text-sm font-medium text-gray-700">Usual preparation time (minutes) *<input type="number" inputMode="numeric" min={MIN_PREP_TIME_MINUTES} max={MAX_PREP_TIME_MINUTES} step={1} value={store.defaultPrepTimeMinutes} onChange={(e) => setStore({ ...store, defaultPrepTimeMinutes: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" /><span className="mt-1 block text-xs font-normal text-gray-500">How long a typical order takes to be ready. You can change this later in settings.</span></label></>}<div className="sm:col-span-2"><AddressAutocompleteInput label={`${Noun} address`} required value={store.address} onChange={(address) => setStore({ ...store, address })} onSelect={(parts) => setStore({ ...store, ...parts })} /></div><Input label="City" required value={store.city} onChange={(e) => setStore({ ...store, city: e.target.value })} /><StateSelect label="State" value={store.state} onChange={(state) => setStore({ ...store, state })} /><Input label="ZIP code" required value={store.zip} onChange={(e) => setStore({ ...store, zip: e.target.value })} /></div></Section>
    <Section title="Photos"><div className="grid gap-4 sm:grid-cols-2"><ImageUpload label={`${Noun} logo`} required={logoRequired} preview={logoPreview || draft.logoUrl} contain onSelect={(file) => selectImage(file, setLogo, setLogoPreview)} /><ImageUpload label={bannerRequired ? `${Noun} banner` : "Banner (optional)"} required={bannerRequired} preview={bannerPreview || draft.bannerUrl} onSelect={(file) => selectImage(file, setBanner, setBannerPreview)} /><ImageUpload label={storeFrontRequired ? `${Noun} front photo` : `${Noun} front photo (optional)`} required={storeFrontRequired} preview={storeFrontPreview || draft.storeFrontUrl} onSelect={(file) => selectImage(file, setStoreFront, setStoreFrontPreview)} /><ImageUpload label={storeInsideRequired ? `Inside ${noun} photo` : `Inside ${noun} photo (optional)`} required={storeInsideRequired} preview={storeInsidePreview || draft.storeInsideUrl} onSelect={(file) => selectImage(file, setStoreInside, setStoreInsidePreview)} />{kind.requiresFoodPermit && <div className="sm:col-span-2"><ImageUpload label={foodPermitRequired ? "Food service or health permit" : "Food permit (optional)"} required={foodPermitRequired} preview={foodPermitPreview || draft.foodPermitUrl} contain onSelect={(file) => selectImage(file, setFoodPermit, setFoodPermitPreview)} /><p className="mt-2 text-xs text-gray-500">A clear photo of the permit from your city or county health department. LIA keeps it private and uses it only to review your application.</p></div>}</div></Section>
    <Section title="Opening hours"><p className="-mt-2 text-xs text-gray-500">We filled in typical hours. Adjust any day, or untick days you are closed.</p><div className="space-y-3">{schedule.map((day, dayIndex) => <div key={day.day} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 rounded-xl border border-gray-100 p-3"><label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={!day.isClosed} onChange={(e) => setSchedule(schedule.map((item, i) => i === dayIndex ? { ...item, isClosed: !e.target.checked } : item))} />{day.day}</label><input type="time" disabled={day.isClosed} value={day.open} onChange={(e) => { setSchedule(schedule.map((item, i) => i === dayIndex ? { ...item, open: e.target.value } : item)); e.currentTarget.blur(); }} className="rounded-lg border p-2 text-sm disabled:bg-gray-100" /><input type="time" disabled={day.isClosed} value={day.close} onChange={(e) => { setSchedule(schedule.map((item, i) => i === dayIndex ? { ...item, close: e.target.value } : item)); e.currentTarget.blur(); }} className="rounded-lg border p-2 text-sm disabled:bg-gray-100" /></div>)}</div></Section>
  </div>}
  {step === "agreement" && <div className="space-y-5"><div className="rounded-xl border border-orange-100 bg-orange-50 p-4"><div className="flex gap-3"><FileText className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" /><div><p className="font-semibold text-gray-900">LIA Merchant Agreement</p><p className="mt-1 text-sm leading-6 text-gray-600">Review the complete agreement provided by LIA before accepting. Electronic acceptance is legally significant and is recorded with your account, but you must still sign the separate paper contract with LIA.</p></div></div></div><div className="rounded-xl border border-gray-100 p-4"><p className="text-sm font-semibold text-gray-900">By accepting, you confirm that:</p><ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6 text-gray-700">{agreementAcknowledgments.map((label) => <li key={label}>{label}</li>)}</ul><label className="mt-4 flex cursor-pointer gap-3 rounded-xl bg-gray-50 p-3 text-sm font-semibold leading-6 text-gray-900"><input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-orange-600" /><span>I agree to all of the statements above.</span></label></div><div className="rounded-xl bg-gray-50 p-4"><Input label="Authorized representative's full legal name" required autoComplete="name" value={representativeName} onChange={(event) => setRepresentativeName(event.target.value)} placeholder={ownerName} /><p className="mt-2 text-xs leading-5 text-gray-500">Enter your name exactly as it appears in the owner details. Selecting Save and continue records your electronic acceptance.</p></div></div>}
  {step === "stripe" && <div className="space-y-5"><div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">LIA never sees your bank account details. Stripe securely collects identity, tax, and payout information. Stripe may review your submission after you return; its status stays synchronized automatically.</div>{stripeRequired && <div className="rounded-xl bg-gray-50 p-4"><p className="font-semibold text-gray-800">Stripe status: <span className="capitalize">{(stripeStatus ?? "not_started").replaceAll("_", " ")}</span></p><p className="mt-1 text-sm text-gray-500">{returnedFromStripe || canFinishStripe ? "Your Stripe submission has been received. Submit the application only when every onboarding step is complete." : "Complete the Stripe-hosted form to continue."}</p></div>}{canFinishStripe ? <button onClick={async () => { setSaving(true); try { await storeOnboardingService.complete(user.uid); router.replace("/store/pending-approval"); } catch (cause) { setMessage(cause instanceof Error ? cause.message : "Unable to submit the store application."); } finally { setSaving(false); } }} disabled={saving} className="w-full rounded-xl bg-green-600 py-3 font-semibold text-white disabled:opacity-50"><CheckCircle2 className="mr-2 inline h-5 w-5" />{saving ? "Submitting…" : `Submit ${noun} application`}</button> : <button onClick={connectStripe} disabled={connecting} className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white disabled:opacity-50">{connecting ? "Opening Stripe..." : stripeStatus && stripeStatus !== "not_started" ? "Continue Stripe setup" : "Connect Stripe"}</button>}</div>}
  {step !== "stripe" && <div className="mt-8"><p aria-live="polite" className={`mb-3 text-right text-xs ${canSave ? "text-green-700" : "text-amber-700"}`}>{canSave ? "All required fields are complete." : `Still needed: ${missingLabels.join(", ")}.`}</p><div className="flex gap-3">{back ? <button onClick={() => navigate(back)} className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-700"><ArrowLeft className="mr-1 inline h-4 w-4" />Back</button> : null}<button onClick={save} disabled={saving || !canSave} className="ml-auto rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : <>Save and continue <ArrowRight className="ml-1 inline h-4 w-4" /></>}</button></div></div>}</section></main>;
}
