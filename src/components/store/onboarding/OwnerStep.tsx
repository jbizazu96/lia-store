import {Camera, FileText, IdCard, Landmark, ShieldCheck, type LucideIcon} from "lucide-react";
import {FormCard, FormField, inputClass} from "@/components/store/StoreFormFields";
import type {StoreKindConfig} from "@/config/storeKinds";
import {formatPhoneNumber} from "@/utils/phone";
import type {BusinessForm, OnboardingErrors, OwnerForm} from "@/utils/storeOnboardingChecks";
import {OnboardingAddressFields} from "./OnboardingAddressFields";
import {PhotoField} from "./PhotoField";
import type {PhotoStepProps} from "./onboardingPhotos";

const BUSINESS_STRUCTURES = [
  {value: "sole_proprietorship", label: "Sole proprietorship"},
  {value: "dba", label: "DBA"},
  {value: "llc", label: "LLC"},
  {value: "partnership", label: "Partnership"},
  {value: "corporation", label: "Corporation"},
];

/* Format a United States EIN as 00-0000000, keeping only its nine digits. */
function formatEin(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 9);
  return digits.length <= 2 ? digits : `${digits.slice(0, 2)}-${digits.slice(2)}`;
}

function ReadyList({kind}: {kind: StoreKindConfig}) {
  const items: {icon: LucideIcon; text: string}[] = [
    {icon: IdCard, text: "A photo of your ID"},
    {icon: Camera, text: `Your logo, and photos of your ${kind.businessNoun} from outside and inside`},
    ...(kind.requiresFoodPermit ? [{icon: ShieldCheck, text: "A photo of your food service or health permit"}] : []),
    {icon: FileText, text: "Your registered business name, and your EIN if you have one"},
    {icon: Landmark, text: "Your bank details, which you’ll enter with Stripe"},
  ];
  return (
    <section className="rounded-2xl border border-orange-200 bg-orange-50 p-5 sm:p-6">
      <h2 className="font-semibold text-slate-900">Before you start, have these ready:</h2>
      <ul className="mt-4 space-y-3">
        {items.map(({icon: Icon, text}) => (
          <li key={text} className="flex items-center gap-3 text-sm text-slate-700">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-orange-700"><Icon aria-hidden="true" className="h-5 w-5" /></span>
            {text}
          </li>
        ))}
      </ul>
    </section>
  );
}

interface OwnerStepProps extends PhotoStepProps {
  kind: StoreKindConfig;
  owner: OwnerForm;
  business: BusinessForm;
  errors: OnboardingErrors;
  onOwner: (values: Partial<OwnerForm>) => void;
  onBusiness: (values: Partial<BusinessForm>) => void;
}

export function OwnerStep({kind, owner, business, errors, photos, onOwner, onBusiness, onPhoto}: OwnerStepProps) {
  return (
    <>
      <ReadyList kind={kind} />

      <FormCard title="Your details" description="Use your legal name, as it appears on your ID.">
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <FormField id="firstName" label="First name" error={errors.firstName}>{(control) => <input {...control} autoComplete="given-name" value={owner.firstName} onChange={(event) => onOwner({firstName: event.target.value})} className={inputClass} />}</FormField>
          <FormField id="lastName" label="Last name" error={errors.lastName}>{(control) => <input {...control} autoComplete="family-name" value={owner.lastName} onChange={(event) => onOwner({lastName: event.target.value})} className={inputClass} />}</FormField>
          <FormField id="email" label="Email" error={errors.email}>{(control) => <input {...control} type="email" autoComplete="email" value={owner.email} onChange={(event) => onOwner({email: event.target.value})} className={inputClass} />}</FormField>
          <FormField id="phone" label="Phone number" error={errors.phone}>{(control) => <input {...control} type="tel" autoComplete="tel-national" value={owner.phone} onChange={(event) => onOwner({phone: formatPhoneNumber(event.target.value)})} className={inputClass} />}</FormField>
        </div>
        <OnboardingAddressFields label="Home address" value={owner} errors={errors} onChange={onOwner} />
      </FormCard>

      <FormCard title="Your ID" description={`We use it to confirm who owns the ${kind.businessNoun}. Customers never see it.`}>
        <div className="max-w-sm">
          <PhotoField label="Photo ID" hint="All four corners showing, and easy to read." optional={!photos.photo.required} preview={photos.photo.preview} added={photos.photo.added} contain error={errors.photo} onSelect={(file) => onPhoto("photo", file)} />
        </div>
      </FormCard>

      <FormCard title="Legal details" description="We pass these to Stripe, so you won’t have to type them again for payouts.">
        <FormField id="registeredName" label="Registered business name" error={errors.registeredName}>{(control) => <input {...control} autoComplete="organization" value={business.registeredName} onChange={(event) => onBusiness({registeredName: event.target.value})} className={inputClass} />}</FormField>
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <FormField id="businessType" label="Business type" error={errors.businessType}>{(control) => (
            <select {...control} value={business.businessType} onChange={(event) => onBusiness({businessType: event.target.value})} className={inputClass}>
              <option value="">Choose a type</option>
              {kind.businessTypes.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          )}</FormField>
          <FormField id="businessStructure" label="Business structure" error={errors.businessStructure}>{(control) => (
            <select {...control} value={business.businessStructure} onChange={(event) => onBusiness({businessStructure: event.target.value})} className={inputClass}>
              <option value="">Choose a structure</option>
              {BUSINESS_STRUCTURES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          )}</FormField>
          <FormField id="ein" label="EIN" optional hint="Your business tax number.">{(control) => <input {...control} inputMode="numeric" maxLength={10} placeholder="00-0000000" value={business.ein} onChange={(event) => onBusiness({ein: formatEin(event.target.value)})} className={inputClass} />}</FormField>
        </div>
      </FormCard>
    </>
  );
}
