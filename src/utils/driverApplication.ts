import {DRIVER_ONBOARDING_STEPS, type DriverOnboardingDraft, type DriverOnboardingStep} from "@/types/driverOnboarding";
import type {DriverDocumentStatus, DriverWorkspaceSummary} from "@/types/driverWorkspace";
import {daysUntil} from "@/utils/driverTodos";

/*
 * Where a driver's application stands. The server checks everything again
 * when a step is saved and when the application is sent.
 */

/** preparing: the photos were sent and LIA is still saving them. locked: the first step comes first. */
export type ApplicationStepState = "done" | "fix" | "preparing" | "open" | "locked";

export interface ApplicationStep {
  step: DriverOnboardingStep;
  state: ApplicationStepState;
}

export type StepErrors = Partial<Record<string, string>>;
export type DocumentPhoto = "drivers-license-front" | "drivers-license-back" | "vehicle-insurance" | "vehicle-registration";

export interface PersonalForm {
  firstName: string;
  middleName: string;
  lastName: string;
  phone: string;
  email: string;
  dateOfBirth: string;
}

export interface AddressForm {
  street: string;
  apartment: string;
  city: string;
  state: string;
  zip: string;
  areaCity: string;
  areaState: string;
  miles: string;
}

export interface VehicleForm {
  method: string;
  make: string;
  model: string;
  year: string;
  color: string;
  licensePlate: string;
  registrationState: string;
}

export interface DocumentsForm {
  issuingState: string;
  licenseExpirationDate: string;
  insuranceProvider: string;
  insuranceExpirationDate: string;
  registrationExpirationDate: string;
}

const DEFAULT_POLICY = {
  minimumAge: 18,
  maximumPreferredRadiusMiles: 50,
  requiredDocuments: {driversLicenseFront: true, driversLicenseBack: true, vehicleInsurance: true, vehicleRegistration: true},
  requireStripeAccount: true,
};

export const applicationPolicy = (draft: DriverOnboardingDraft) => draft.applicationPolicy ?? DEFAULT_POLICY;

/** Keeps only the fields that have a problem. */
function onlyErrors(checks: Record<string, string | false>): StepErrors {
  return Object.fromEntries(Object.entries(checks).filter((entry): entry is [string, string] => Boolean(entry[1])));
}

function age(birth: string, now: Date): number {
  const [year, month, day] = birth.split("-").map(Number);
  const hadBirthday = now.getMonth() + 1 > month || (now.getMonth() + 1 === month && now.getDate() >= day);
  return now.getFullYear() - year - (hadBirthday ? 0 : 1);
}

export function personalErrors(form: PersonalForm, minimumAge: number, now = new Date()): StepErrors {
  return onlyErrors({
    firstName: !form.firstName.trim() && "Enter your first name.",
    lastName: !form.lastName.trim() && "Enter your last name.",
    email: !/^\S+@\S+\.\S+$/.test(form.email.trim()) && "Enter a full email address, like you@example.com.",
    phone: form.phone.replace(/\D/g, "").length !== 10 && "Enter a 10-digit phone number.",
    dateOfBirth: !form.dateOfBirth
      ? "Enter your date of birth."
      : !(age(form.dateOfBirth, now) >= minimumAge) && `You must be at least ${minimumAge} to drive with LIA.`,
  });
}

export function addressErrors(form: AddressForm, maximumMiles: number): StepErrors {
  const miles = Number(form.miles);
  return onlyErrors({
    street: !form.street.trim() && "Enter your street address.",
    city: !form.city.trim() && "Enter your city.",
    state: !form.state && "Choose a state.",
    zip: !form.zip.trim() && "Enter your ZIP code.",
    areaCity: !form.areaCity.trim() && "Enter a city.",
    areaState: !form.areaState && "Choose a state.",
    miles: !(miles >= 1 && miles <= maximumMiles) && `Enter a number from 1 to ${maximumMiles}.`,
  });
}

export function vehicleErrors(form: VehicleForm, now = new Date()): StepErrors {
  const year = Number(form.year);
  const newest = now.getFullYear() + 1;
  return onlyErrors({
    method: !form.method && "Choose what you will drive.",
    make: !form.make.trim() && "Enter the make.",
    model: !form.model.trim() && "Enter the model.",
    year: !(Number.isInteger(year) && year >= 1900 && year <= newest) && `Enter a year from 1900 to ${newest}.`,
    color: !form.color.trim() && "Enter the color.",
    licensePlate: !form.licensePlate.trim() && "Enter the license plate.",
    registrationState: !form.registrationState && "Choose a state.",
  });
}

const isFuture = (date: string, now: Date) => (daysUntil(date, now) ?? 0) > 0;

interface ApplicationDocument extends DriverDocumentStatus {
  /** Whether LIA asks for it at all. */
  required: boolean;
  photos: Array<{key: DocumentPhoto; url?: string; required: boolean}>;
}

/** The three documents, under the same names as on the Documents page. */
export function applicationDocuments(draft: DriverOnboardingDraft): ApplicationDocument[] {
  const {driversLicense, vehicleInsurance, vehicleRegistration} = draft;
  const required = applicationPolicy(draft).requiredDocuments;
  const document = (
    label: string,
    saved: typeof driversLicense | typeof vehicleInsurance | typeof vehicleRegistration,
    photos: ApplicationDocument["photos"],
  ): ApplicationDocument => ({
    label,
    photos,
    required: photos.some((photo) => photo.required),
    reviewStatus: photos.some((photo) => photo.url) ? saved.reviewStatus : "missing",
    expirationDate: saved.expirationDate || undefined,
    rejectionReason: saved.rejectionReason ?? undefined,
  });

  return [
    {
      ...document("Driver license", driversLicense, [
        {key: "drivers-license-front", url: driversLicense.frontDocumentUrl, required: required.driversLicenseFront},
        {key: "drivers-license-back", url: driversLicense.backDocumentUrl, required: required.driversLicenseBack},
      ]),
      issuingState: driversLicense.issuingState,
    },
    {
      ...document("Vehicle insurance", vehicleInsurance, [{key: "vehicle-insurance", url: vehicleInsurance.documentUrl, required: required.vehicleInsurance}]),
      provider: vehicleInsurance.provider,
    },
    document("Vehicle registration", vehicleRegistration, [{key: "vehicle-registration", url: vehicleRegistration.documentUrl, required: required.vehicleRegistration}]),
  ];
}

/** `chosen` are photos picked on the page and not sent yet. */
export function documentErrors(draft: DriverOnboardingDraft, form: DocumentsForm, chosen: Partial<Record<DocumentPhoto, unknown>>, now = new Date()): StepErrors {
  const [license, insurance, registration] = applicationDocuments(draft);
  const photoErrors = [license, insurance, registration].flatMap(({photos, reviewStatus}) => {
    const refused = reviewStatus === "rejected" && !photos.some(({key}) => chosen[key]);
    return photos.map(({key, url, required}) => [
      key,
      !chosen[key] && (refused ? "Add a new photo." : required && !url && "Add a photo."),
    ] as const);
  });
  const endDate = (required: boolean, date: string) => required && !isFuture(date, now) && (date ? "This date has passed. Use one that is still good." : "Enter the day it ends.");
  return onlyErrors({
    ...Object.fromEntries(photoErrors),
    issuingState: license.required && !form.issuingState && "Choose a state.",
    licenseExpirationDate: endDate(license.required, form.licenseExpirationDate),
    insuranceExpirationDate: endDate(insurance.required, form.insuranceExpirationDate),
    registrationExpirationDate: endDate(registration.required, form.registrationExpirationDate),
  });
}

function documentsState(draft: DriverOnboardingDraft, now: Date): ApplicationStepState {
  const documents = applicationDocuments(draft);
  if (documents.some(({reviewStatus}) => reviewStatus === "rejected")) return "fix";
  const errors = documentErrors(draft, {
    issuingState: draft.driversLicense.issuingState,
    licenseExpirationDate: draft.driversLicense.expirationDate,
    insuranceProvider: draft.vehicleInsurance.provider,
    insuranceExpirationDate: draft.vehicleInsurance.expirationDate,
    registrationExpirationDate: draft.vehicleRegistration.expirationDate,
  }, {}, now);
  const missing = Object.keys(errors);
  if (missing.length === 0) return "done";
  /* The server saves the dates only together with the photos, so photos alone can't be missing. */
  const photos = documents.flatMap((document) => document.photos.map(({key}) => key as string));
  return missing.every((field) => photos.includes(field)) ? "preparing" : "open";
}

function isDone(draft: DriverOnboardingDraft, step: DriverOnboardingStep, now: Date): boolean {
  const policy = applicationPolicy(draft);
  const {address, serviceArea, vehicle, agreements} = draft;
  const clean = (errors: StepErrors) => Object.keys(errors).length === 0;
  switch (step) {
    case "personal-information":
      return clean(personalErrors(draft, policy.minimumAge, now));
    case "address-service-area":
      return typeof address.latitude === "number" && clean(addressErrors({
        ...address, areaCity: serviceArea.city, areaState: serviceArea.state, miles: String(serviceArea.preferredRadiusMiles ?? ""),
      }, policy.maximumPreferredRadiusMiles));
    case "vehicle-information":
      return clean(vehicleErrors({...vehicle, method: draft.deliveryMethod, year: String(vehicle.year ?? "")}, now));
    case "agreement":
      return agreements.terms.accepted && agreements.privacyPolicy.accepted && agreements.driverAgreement.accepted && agreements.informationCertifiedAccurate;
    case "stripe":
      return !policy.requireStripeAccount || draft.stripeAccountStatus === "complete" || draft.stripeAccountStatus === "pending_verification";
    case "documents":
      return false;
  }
}

export function applicationSteps(draft: DriverOnboardingDraft, now = new Date()): ApplicationStep[] {
  /* The other steps are saved in the record that the first one makes. */
  const started = isDone(draft, "personal-information", now);
  return DRIVER_ONBOARDING_STEPS.map((step) => ({
    step,
    state: !started && step !== "personal-information"
      ? "locked"
      : step === "documents" ? documentsState(draft, now) : isDone(draft, step, now) ? "done" : "open",
  }));
}

/** Stripe's answer, in the same shape as on the Bank page. */
export function applicationStripe(draft: DriverOnboardingDraft): DriverWorkspaceSummary["stripe"] {
  const status = draft.stripeAccountStatus ?? "not_started";
  return {
    status,
    transfersEnabled: draft.stripeTransfersEnabled === true,
    payoutsEnabled: draft.stripePayoutsEnabled === true,
    requiresAction: draft.stripeRequiresAction === true || !["complete", "pending_verification"].includes(status),
  };
}
