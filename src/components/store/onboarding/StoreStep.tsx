import {FormCard, FormField, inputClass} from "@/components/store/StoreFormFields";
import {StoreSchedule} from "@/components/store/settings/StoreSchedule";
import {MAX_PREP_TIME_MINUTES, MIN_PREP_TIME_MINUTES, type StoreKindConfig} from "@/config/storeKinds";
import type {StoreScheduleDay} from "@/types/store";
import {formatPhoneNumber} from "@/utils/phone";
import type {OnboardingErrors, OnboardingPhotoKey, StoreForm} from "@/utils/storeOnboardingChecks";
import {OnboardingAddressFields} from "./OnboardingAddressFields";
import {PhotoField} from "./PhotoField";
import type {PhotoStepProps} from "./onboardingPhotos";

interface StoreStepProps extends PhotoStepProps {
  kind: StoreKindConfig;
  store: StoreForm;
  schedule: StoreScheduleDay[];
  /** The email and phone were copied from the owner's own details. */
  contactPrefilled: boolean;
  errors: OnboardingErrors;
  onStore: (values: Partial<StoreForm>) => void;
  onSchedule: (schedule: StoreScheduleDay[]) => void;
}

export function StoreStep({kind, store, schedule, contactPrefilled, errors, photos, onStore, onSchedule, onPhoto}: StoreStepProps) {
  const noun = kind.businessNoun;
  const photo = (key: OnboardingPhotoKey, label: string, hint: string, contain = false) => (
    <PhotoField label={label} hint={hint} optional={!photos[key].required} preview={photos[key].preview} added={photos[key].added} contain={contain} error={errors[key]} onSelect={(file) => onPhoto(key, file)} />
  );

  return (
    <>
      <FormCard title={`About your ${noun}`} description={`Customers see this on your ${noun}’s page.`}>
        <FormField id="name" label="Name" error={errors.name}>{(control) => <input {...control} autoComplete="organization" value={store.name} onChange={(event) => onStore({name: event.target.value})} className={inputClass} />}</FormField>
        <FormField id="description" label="Description" hint={`A sentence or two about what makes your ${noun} special.`} error={errors.description}>{(control) => <textarea {...control} rows={3} value={store.description} onChange={(event) => onStore({description: event.target.value})} className={`${inputClass} !h-auto min-h-28 py-3`} />}</FormField>
        {kind.usesPrepTime && (
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <FormField id="cuisineType" label="Type of food" error={errors.cuisineType}>{(control) => (
              <select {...control} value={store.cuisineType} onChange={(event) => onStore({cuisineType: event.target.value})} className={inputClass}>
                <option value="">Choose a type</option>
                {kind.cuisineTypes.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            )}</FormField>
            <FormField id="defaultPrepTimeMinutes" label="Minutes to prepare an order" hint="For a typical order. You can change it later." error={errors.defaultPrepTimeMinutes}>{(control) => <input {...control} type="number" inputMode="numeric" min={MIN_PREP_TIME_MINUTES} max={MAX_PREP_TIME_MINUTES} step={1} value={store.defaultPrepTimeMinutes} onChange={(event) => onStore({defaultPrepTimeMinutes: event.target.value})} className={inputClass} />}</FormField>
          </div>
        )}
      </FormCard>

      <FormCard title="Contact and address" description={contactPrefilled ? `We filled in your own email and phone. Change them if your ${noun} has its own.` : undefined}>
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <FormField id="email" label="Email" error={errors.email}>{(control) => <input {...control} type="email" autoComplete="email" value={store.email} onChange={(event) => onStore({email: event.target.value})} className={inputClass} />}</FormField>
          <FormField id="phone" label="Phone number" error={errors.phone}>{(control) => <input {...control} type="tel" autoComplete="tel-national" value={store.phone} onChange={(event) => onStore({phone: formatPhoneNumber(event.target.value)})} className={inputClass} />}</FormField>
        </div>
        <FormField id="websiteUrl" label="Website (optional)" hint={`If your ${noun} has its own. Customers can open it from your page.`} error={errors.websiteUrl}>{(control) => <input {...control} type="text" inputMode="url" autoComplete="url" autoCapitalize="none" maxLength={200} placeholder="www.example.com" value={store.websiteUrl} onChange={(event) => onStore({websiteUrl: event.target.value})} className={inputClass} />}</FormField>
        <OnboardingAddressFields label="Street address" value={store} errors={errors} onChange={onStore} />
      </FormCard>

      <FormCard title="Photos" description="Bright, clear photos help customers trust you.">
        <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
          {photo("logo", "Logo", "A square image works best.", true)}
          {photo("banner", "Cover photo", "Wide, for the top of your page.")}
          {photo("front", "Outside", `The front of your ${noun}.`)}
          {photo("inside", "Inside", "Your shelves, counter or tables.")}
        </div>
      </FormCard>

      {kind.requiresFoodPermit && (
        <FormCard title="Food permit" description="Only LIA sees this. We use it to review your application.">
          <div className="max-w-sm">{photo("permit", "Food service or health permit", "From your city or county health department.", true)}</div>
        </FormCard>
      )}

      <StoreSchedule store={{schedule}} onChange={(values) => onSchedule(values.schedule)} errors={errors} />
    </>
  );
}
