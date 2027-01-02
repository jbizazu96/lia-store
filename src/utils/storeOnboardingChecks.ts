import {readWebsite} from "@/utils/website";
import {MAX_PREP_TIME_MINUTES, MIN_PREP_TIME_MINUTES, normalizePrepTimeMinutes, type StoreKindConfig} from "@/config/storeKinds";
import {getStoreScheduleValidationError} from "@/services/store/storeScheduleValidation";
import type {StoreScheduleDay} from "@/types/store";

/*
 * What is still missing on each onboarding page, as one plain sentence per
 * field. The server checks everything again when a page is saved.
 */

export type OnboardingErrors = Partial<Record<string, string>>;

export interface OnboardingAddress {
  address: string;
  city: string;
  state: string;
  zip: string;
}

export interface OwnerForm extends OnboardingAddress {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface BusinessForm {
  businessType: string;
  registeredName: string;
  ein: string;
  businessStructure: string;
}

export interface StoreForm extends OnboardingAddress {
  name: string;
  email: string;
  phone: string;
  description: string;
  websiteUrl: string;
  cuisineType: string;
  defaultPrepTimeMinutes: string;
}

export type OnboardingPhotoKey = "photo" | "logo" | "banner" | "front" | "inside" | "permit";

/** Keeps only the fields that have a problem. */
function onlyErrors(checks: Record<string, string | false | null>): OnboardingErrors {
  return Object.fromEntries(Object.entries(checks).filter((entry): entry is [string, string] => Boolean(entry[1])));
}

const contactChecks = (form: {email: string; phone: string}) => ({
  email: !form.email.trim() ? "Enter an email address." : !form.email.includes("@") && "Enter a full email address, like you@example.com.",
  phone: form.phone.replace(/\D/g, "").length < 10 && "Enter a 10-digit phone number.",
});

const addressChecks = (form: OnboardingAddress) => ({
  address: !form.address.trim() && "Enter the street address.",
  city: !form.city.trim() && "Enter the city.",
  state: !form.state.trim() && "Choose a state.",
  zip: !form.zip.trim() && "Enter the ZIP code.",
});

export function ownerStepErrors(owner: OwnerForm, business: BusinessForm, photoMissing: boolean): OnboardingErrors {
  return onlyErrors({
    firstName: !owner.firstName.trim() && "Enter your first name.",
    lastName: !owner.lastName.trim() && "Enter your last name.",
    ...contactChecks(owner),
    ...addressChecks(owner),
    photo: photoMissing && "Add a photo of your ID.",
    businessType: !business.businessType && "Choose a business type.",
    registeredName: !business.registeredName.trim() && "Enter the registered business name.",
    businessStructure: !business.businessStructure && "Choose a business structure.",
  });
}

export function storeStepErrors(
  store: StoreForm,
  schedule: StoreScheduleDay[],
  kind: Pick<StoreKindConfig, "businessNoun" | "usesPrepTime">,
  missingPhotos: OnboardingPhotoKey[],
): OnboardingErrors {
  const noun = kind.businessNoun;
  const missing = (key: OnboardingPhotoKey, message: string) => missingPhotos.includes(key) && message;
  return onlyErrors({
    name: !store.name.trim() && `Enter your ${noun}’s name.`,
    description: !store.description.trim() && `Write a short description of your ${noun}.`,
    ...contactChecks(store),
    websiteUrl: readWebsite(store.websiteUrl) === null && "Enter a full address, like www.example.com, or leave it empty.",
    cuisineType: kind.usesPrepTime && !store.cuisineType && "Choose a type of food.",
    defaultPrepTimeMinutes: kind.usesPrepTime && normalizePrepTimeMinutes(store.defaultPrepTimeMinutes) === null &&
      `Enter a whole number from ${MIN_PREP_TIME_MINUTES} to ${MAX_PREP_TIME_MINUTES}.`,
    ...addressChecks(store),
    logo: missing("logo", "Add your logo."),
    banner: missing("banner", "Add a cover photo."),
    front: missing("front", `Add a photo of the front of your ${noun}.`),
    inside: missing("inside", `Add a photo of the inside of your ${noun}.`),
    permit: missing("permit", "Add a photo of your permit."),
    schedule: getStoreScheduleValidationError(schedule),
  });
}

export function agreementStepErrors(agreed: boolean, representativeName: string, ownerName: string): OnboardingErrors {
  const typed = representativeName.trim();
  return onlyErrors({
    agreed: !agreed && "Tick the box to agree.",
    representativeName: !typed
      ? "Type your full legal name."
      : typed.toLocaleLowerCase() !== ownerName.toLocaleLowerCase() && `This must match the name on the first page: ${ownerName}.`,
  });
}
