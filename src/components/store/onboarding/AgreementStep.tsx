import {Check, PenLine} from "lucide-react";
import {FieldError, FormCard, FormField, focusRing, inputClass} from "@/components/store/StoreFormFields";
import type {OnboardingErrors} from "@/utils/storeOnboardingChecks";

/* Legal wording. The server records acceptance of exactly these statements. */
const agreementAcknowledgments = [
  "I have read and understood the LIA Merchant Agreement.",
  "I have authority to enter into this Agreement for the Merchant.",
  "I agree to comply with LIA’s product-quality and food-safety standards.",
  "I understand LIA may issue refunds and recover Merchant-responsible amounts.",
  "I understand serious or repeated violations may result in suspension or termination.",
  "I agree to protect LIA customers by providing safe, fresh, accurately represented, and acceptable-quality products.",
] as const;

interface AgreementStepProps {
  agreed: boolean;
  representativeName: string;
  ownerName: string;
  errors: OnboardingErrors;
  onAgreed: (agreed: boolean) => void;
  onRepresentativeName: (name: string) => void;
}

export function AgreementStep({agreed, representativeName, ownerName, errors, onAgreed, onRepresentativeName}: AgreementStepProps) {
  return (
    <>
      <section className="flex gap-4 rounded-2xl border border-orange-200 bg-orange-50 p-5 sm:p-6">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-orange-700"><PenLine aria-hidden="true" className="h-5 w-5" /></span>
        <div>
          <h2 className="font-semibold text-slate-900">Read the full agreement first</h2>
          <p className="mt-1 text-sm leading-6 text-slate-700">Review the complete LIA Merchant Agreement that LIA gave you before accepting. Accepting here is legally binding and is recorded with your account. You must still sign the separate paper contract with LIA.</p>
        </div>
      </section>

      <FormCard title="By accepting, you confirm that:">
        <ul className="space-y-3.5">
          {agreementAcknowledgments.map((statement) => (
            <li key={statement} className="flex gap-3 text-sm leading-6 text-slate-700">
              <Check aria-hidden="true" strokeWidth={2.5} className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" /> {statement}
            </li>
          ))}
        </ul>
        <div>
          <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 font-semibold text-slate-900 transition-colors ${errors.agreed ? "border-red-400" : agreed ? "border-orange-500 bg-orange-50" : "border-slate-300 hover:bg-slate-50"}`}>
            <input type="checkbox" checked={agreed} aria-invalid={Boolean(errors.agreed)} aria-describedby={errors.agreed ? "agreed-error" : undefined} onChange={(event) => onAgreed(event.target.checked)} className={`h-5 w-5 shrink-0 rounded accent-orange-600 ${focusRing}`} />
            I agree to all of the statements above.
          </label>
          {errors.agreed && <FieldError id="agreed-error">{errors.agreed}</FieldError>}
        </div>
      </FormCard>

      <FormCard title="Sign with your name">
        <FormField id="representativeName" label="Authorized representative’s full legal name" hint="Type it exactly as you did on the first page. Selecting “Accept and continue” records your electronic acceptance." error={errors.representativeName}>{(control) => <input {...control} autoComplete="name" placeholder={ownerName} value={representativeName} onChange={(event) => onRepresentativeName(event.target.value)} className={inputClass} />}</FormField>
      </FormCard>
    </>
  );
}
