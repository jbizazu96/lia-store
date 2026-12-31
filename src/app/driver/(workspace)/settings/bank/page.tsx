"use client";

import {BankCard} from "@/components/driver/account/BankCard";
import {AccountPage, DriverSummaryContent} from "@/components/driver/account/DriverAccountPage";

export default function DriverBankPage() {
  return (
    <AccountPage title="Bank" text="LIA pays you through Stripe. Your bank details stay with Stripe.">
      <DriverSummaryContent>{({summary, load}) => <BankCard stripe={summary.stripe} onChecked={() => load(true)} />}</DriverSummaryContent>
    </AccountPage>
  );
}
