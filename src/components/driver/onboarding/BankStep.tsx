"use client";

import {BankCard} from "@/components/driver/account/BankCard";
import {applicationStripe} from "@/utils/driverApplication";
import {useDriverApplication} from "./DriverApplicationProvider";
import {StepPage} from "./StepForm";

export function BankStep() {
  const {draft, refresh} = useDriverApplication();
  return (
    <StepPage step="stripe" title="Your bank" text="Stripe sends your pay to your bank. It asks for your identity and bank details, then brings you back here.">
      <BankCard stripe={applicationStripe(draft)} onChecked={refresh} />
      <p className="px-1 text-sm leading-6 text-slate-600">LIA never sees your bank account number. Stripe keeps it safe.</p>
    </StepPage>
  );
}
