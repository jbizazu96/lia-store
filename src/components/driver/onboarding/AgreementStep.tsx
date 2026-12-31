"use client";

import {useState} from "react";
import {FormCard, focusRing} from "@/components/store/StoreFormFields";
import {driverOnboardingService} from "@/services/driver/driverOnboardingService";
import {useDriverApplication} from "./DriverApplicationProvider";
import {StepForm} from "./StepForm";

/* Legal wording. The server records acceptance of exactly these statements. */
const STATEMENTS = [
  {key: "acceptedTerms", text: "I accept the LIA Terms of Service."},
  {key: "acceptedPrivacyPolicy", text: "I accept the LIA Privacy Policy."},
  {key: "acceptedDriverAgreement", text: "I accept the Driver Agreement, including the 70% delivery-fee and 100% tip payout terms."},
  {key: "informationCertifiedAccurate", text: "I certify that the information and documents in this application are accurate and current."},
] as const;

export function AgreementStep() {
  const {draft} = useDriverApplication();
  const {terms, privacyPolicy, driverAgreement, informationCertifiedAccurate} = draft.agreements;
  const [accepted, setAccepted] = useState({
    acceptedTerms: terms.accepted,
    acceptedPrivacyPolicy: privacyPolicy.accepted,
    acceptedDriverAgreement: driverAgreement.accepted,
    informationCertifiedAccurate,
  });

  return (
    <StepForm
      step="agreement" title="Your agreement with LIA" text="Read each line and tick it."
      saveLabel="Accept"
      problems={Object.fromEntries(STATEMENTS.filter(({key}) => !accepted[key]).map(({key}) => [key, "Tick this to go on."]))}
      save={() => driverOnboardingService.saveAgreement(draft.driverId, accepted)}
    >
      {(errors) => (
        <>
          <FormCard title="How you’re paid">
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6 text-slate-700 marker:text-orange-500">
              <li>You get delivery pay for each delivery you finish.</li>
              <li>You keep all of every tip.</li>
              <li>LIA sends your pay to Stripe, and Stripe sends it to your bank.</li>
            </ul>
          </FormCard>
          <FormCard title="What you accept">
            <div className="space-y-3">
              {STATEMENTS.map(({key, text}) => (
                <label key={key} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm leading-6 text-slate-900 transition-colors ${errors[key] ? "border-red-400" : accepted[key] ? "border-orange-500 bg-orange-50" : "border-slate-300 hover:bg-slate-50"}`}>
                  <input type="checkbox" checked={accepted[key]} aria-invalid={Boolean(errors[key])} onChange={(event) => setAccepted((current) => ({...current, [key]: event.target.checked}))} className={`mt-0.5 h-5 w-5 shrink-0 rounded accent-orange-600 ${focusRing}`} />
                  {text}
                </label>
              ))}
            </div>
            <a href="/legal/privacy" target="_blank" rel="noreferrer" className={`inline-block rounded-md text-sm font-semibold text-orange-700 underline hover:text-orange-800 ${focusRing}`}>Read the Privacy Policy</a>
          </FormCard>
        </>
      )}
    </StepForm>
  );
}
