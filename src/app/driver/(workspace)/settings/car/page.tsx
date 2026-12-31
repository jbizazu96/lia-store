"use client";

import {AccountPage, DriverSummaryContent} from "@/components/driver/account/DriverAccountPage";
import {CarForm} from "@/components/driver/account/ProfileForms";

export default function DriverCarPage() {
  return (
    <AccountPage title="Car">
      <DriverSummaryContent form>{({summary}) => <CarForm profile={summary.profile} />}</DriverSummaryContent>
    </AccountPage>
  );
}
