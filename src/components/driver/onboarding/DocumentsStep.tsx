"use client";

import {useState} from "react";
import {StateField, TextField} from "@/components/driver/DriverFields";
import {PhotoField} from "@/components/store/onboarding/PhotoField";
import {FormCard} from "@/components/store/StoreFormFields";
import {driverOnboardingService} from "@/services/driver/driverOnboardingService";
import {applicationDocuments, documentErrors, type DocumentPhoto, type DocumentsForm} from "@/utils/driverApplication";
import {useDriverApplication} from "./DriverApplicationProvider";
import {StepForm} from "./StepForm";
import {usePhotos} from "./usePhotos";

const PHOTO_LABELS: Record<DocumentPhoto, string> = {
  "drivers-license-front": "Front of your license",
  "drivers-license-back": "Back of your license",
  "vehicle-insurance": "Your insurance card",
  "vehicle-registration": "Your registration",
};

function tomorrow(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function DocumentsStep() {
  const {draft} = useDriverApplication();
  const {files, previews, sizeErrors, pick} = usePhotos<DocumentPhoto>();
  const [form, setForm] = useState<DocumentsForm>({
    issuingState: draft.driversLicense.issuingState,
    licenseExpirationDate: draft.driversLicense.expirationDate,
    insuranceProvider: draft.vehicleInsurance.provider,
    insuranceExpirationDate: draft.vehicleInsurance.expirationDate,
    registrationExpirationDate: draft.vehicleRegistration.expirationDate,
  });
  const change = (values: Partial<DocumentsForm>) => setForm((current) => ({...current, ...values}));
  const [license, insurance, registration] = applicationDocuments(draft);
  const endDate = {type: "date", min: tomorrow()};

  const photosOf = ({photos, reviewStatus}: typeof license, errors: Partial<Record<string, string>>) => photos.map(({key, url, required}) => (
    <PhotoField key={key} label={PHOTO_LABELS[key]} hint="Every corner in the photo." contain optional={!required} preview={previews[key] ?? (reviewStatus === "rejected" ? undefined : url)} added={Boolean(files[key] ?? (reviewStatus !== "rejected" && url))} error={errors[key]} onSelect={(file) => pick(key, file)} />
  ));
  const refused = ({reviewStatus, rejectionReason}: typeof license) => reviewStatus === "rejected" && (
    <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900"><span className="font-semibold">LIA needs a new photo.</span> {rejectionReason}</p>
  );

  return (
    <StepForm
      step="documents" title="Your documents" text="Lay each one flat in good light. LIA uses these photos to check your application."
      problems={{...documentErrors(draft, form, files), ...sizeErrors}}
      save={() => driverOnboardingService.saveDocuments(draft.driverId, {...form, files})}
    >
      {(errors) => (
        <>
          <FormCard title="Driver’s license">
            {refused(license)}
            <div className="grid gap-5 sm:grid-cols-2">
              {photosOf(license, errors)}
              <StateField id="issuingState" label="State on the license" value={form.issuingState} error={errors.issuingState} onChange={(issuingState) => change({issuingState})} />
              <TextField id="licenseExpirationDate" label="The day your license ends" value={form.licenseExpirationDate} error={errors.licenseExpirationDate} onChange={(licenseExpirationDate) => change({licenseExpirationDate})} input={endDate} />
            </div>
          </FormCard>
          <FormCard title="Insurance">
            {refused(insurance)}
            <div className="grid gap-5 sm:grid-cols-2">
              {photosOf(insurance, errors)}
              <div className="space-y-5">
                <TextField id="insuranceExpirationDate" label="The day your insurance ends" value={form.insuranceExpirationDate} error={errors.insuranceExpirationDate} onChange={(insuranceExpirationDate) => change({insuranceExpirationDate})} input={endDate} />
                <TextField id="insuranceProvider" label="Insurance company" optional value={form.insuranceProvider} onChange={(insuranceProvider) => change({insuranceProvider})} />
              </div>
            </div>
          </FormCard>
          <FormCard title="Registration">
            {refused(registration)}
            <div className="grid gap-5 sm:grid-cols-2">
              {photosOf(registration, errors)}
              <TextField id="registrationExpirationDate" label="The day your registration ends" value={form.registrationExpirationDate} error={errors.registrationExpirationDate} onChange={(registrationExpirationDate) => change({registrationExpirationDate})} input={endDate} />
            </div>
          </FormCard>
        </>
      )}
    </StepForm>
  );
}
