"use client";

import {AccountPage, DriverSummaryContent} from "@/components/driver/account/DriverAccountPage";
import {DetailsForm} from "@/components/driver/account/ProfileForms";

export default function DriverDetailsPage() {
  return (
    <AccountPage title="Your details">
      <DriverSummaryContent form>{({summary}) => <DetailsForm profile={summary.profile} />}</DriverSummaryContent>
    </AccountPage>
  );
}
