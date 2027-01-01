"use client";

import {AccountPage} from "@/components/driver/account/DriverAccountPage";
import {HelpTopics} from "@/components/driver/account/HelpTopics";
import {SupportChat} from "@/components/support/SupportChat";

export default function DriverHelpPage() {
  return (
    <AccountPage title="Help">
      <SupportChat />
      <h2 className="pt-3 text-lg font-semibold text-slate-900">Common questions</h2>
      <HelpTopics />
    </AccountPage>
  );
}
