"use client";

import {useState} from "react";
import {TextField} from "@/components/driver/DriverFields";
import {PhotoField} from "@/components/store/onboarding/PhotoField";
import {FormCard} from "@/components/store/StoreFormFields";
import {useAuth} from "@/context/AuthContext";
import {driverOnboardingService} from "@/services/driver/driverOnboardingService";
import {applicationPolicy, personalErrors, type PersonalForm} from "@/utils/driverApplication";
import {formatPhoneNumber} from "@/utils/phone";
import {useDriverApplication} from "./DriverApplicationProvider";
import {StepForm} from "./StepForm";
import {usePhotos} from "./usePhotos";

export function PersonalStep() {
  const {user} = useAuth();
  const {draft} = useDriverApplication();
  const {files, previews, sizeErrors, pick} = usePhotos<"photo">();
  const [form, setForm] = useState<PersonalForm>(() => {
    /* A new driver has given a name and email when making the account. */
    const [first = "", ...rest] = (user?.displayName ?? "").trim().split(/\s+/);
    return {
      firstName: draft.firstName || first,
      middleName: draft.middleName,
      lastName: draft.lastName || rest.join(" "),
      phone: draft.phone,
      email: draft.email || (user?.email ?? ""),
      dateOfBirth: draft.dateOfBirth,
    };
  });
  const change = (values: Partial<PersonalForm>) => setForm((current) => ({...current, ...values}));
  const {minimumAge} = applicationPolicy(draft);

  return (
    <StepForm
      step="personal-information" title="About you" text="Write your name as it is on your driver’s license."
      problems={{...personalErrors(form, minimumAge), ...sizeErrors}}
      save={() => driverOnboardingService.savePersonalInformation(draft.driverId, {...form, profilePhoto: files.photo ?? null})}
    >
      {(errors) => (
        <>
          <FormCard title="Your name">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField id="firstName" label="First name" value={form.firstName} error={errors.firstName} onChange={(firstName) => change({firstName})} input={{autoComplete: "given-name"}} />
              <TextField id="lastName" label="Last name" value={form.lastName} error={errors.lastName} onChange={(lastName) => change({lastName})} input={{autoComplete: "family-name"}} />
              <TextField id="middleName" label="Middle name" optional value={form.middleName} onChange={(middleName) => change({middleName})} input={{autoComplete: "additional-name"}} />
              <TextField id="dateOfBirth" label="Date of birth" value={form.dateOfBirth} error={errors.dateOfBirth} hint={`You must be at least ${minimumAge}.`} onChange={(dateOfBirth) => change({dateOfBirth})} input={{type: "date", autoComplete: "bday"}} />
            </div>
          </FormCard>
          <FormCard title="How LIA can reach you">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField id="phone" label="Phone" value={form.phone} error={errors.phone} onChange={(phone) => change({phone: formatPhoneNumber(phone)})} input={{type: "tel", inputMode: "tel", autoComplete: "tel-national", placeholder: "(000) 000 - 0000"}} />
              <TextField id="email" label="Email" value={form.email} error={errors.email} onChange={(email) => change({email})} input={{type: "email", autoComplete: "email"}} />
            </div>
          </FormCard>
          <FormCard title="Your photo">
            <div className="max-w-xs"><PhotoField label="A clear photo of your face" hint="You can also add it later." optional preview={previews.photo ?? draft.profilePhotoUrl} added={Boolean(files.photo ?? draft.profilePhotoUrl)} error={errors.photo} onSelect={(file) => pick("photo", file)} /></div>
          </FormCard>
        </>
      )}
    </StepForm>
  );
}
