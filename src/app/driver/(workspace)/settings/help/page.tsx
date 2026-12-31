"use client";

import {AccountPage} from "@/components/driver/account/DriverAccountPage";
import {HelpTopics} from "@/components/driver/account/HelpTopics";
import {AccountSupportForm} from "@/components/support/AccountSupportForm";

export default function DriverHelpPage() {
  return (
    <AccountPage title="Help">
      <HelpTopics />
      <AccountSupportForm accountLabel="driver" />
    </AccountPage>
  );
}
