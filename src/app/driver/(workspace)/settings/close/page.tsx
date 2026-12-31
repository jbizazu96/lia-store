"use client";

import {AccountPage} from "@/components/driver/account/DriverAccountPage";
import {CloseAccount} from "@/components/driver/account/CloseAccount";

export default function DriverCloseAccountPage() {
  return <AccountPage title="Delete your account"><CloseAccount /></AccountPage>;
}
