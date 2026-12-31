"use client";

import {AccountPage} from "@/components/driver/account/DriverAccountPage";
import {SecuritySection} from "@/components/store/settings/SecuritySection";

export default function DriverPasswordPage() {
  return <AccountPage title="Password"><SecuritySection /></AccountPage>;
}
