"use client";

import {AccountMenu} from "@/components/driver/account/AccountMenu";
import {DriverSummaryContent} from "@/components/driver/account/DriverAccountPage";

export default function DriverAccountMenuPage() {
  return <DriverSummaryContent>{({summary}) => <AccountMenu summary={summary} />}</DriverSummaryContent>;
}
