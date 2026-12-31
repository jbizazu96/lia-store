"use client";

import {AccountPage, DriverSummaryContent} from "@/components/driver/account/DriverAccountPage";
import {AddressForm} from "@/components/driver/account/ProfileForms";

export default function DriverAddressPage() {
  return (
    <AccountPage title="Address and area">
      <DriverSummaryContent form>{({summary}) => <AddressForm profile={summary.profile} />}</DriverSummaryContent>
    </AccountPage>
  );
}
