"use client";

import {WorkspaceLogin} from "@/components/auth/WorkspaceLogin";
import type {AccountType} from "@/components/auth/RoleGuard";
import {DRIVER_SIGN_IN} from "@/services/driver/driverHeadStart";
import {syncEmailVerification} from "@/services/auth/syncEmailVerification";

const DRIVER_ACCOUNTS: AccountType[] = ["driver"];

/** Shown at /login on the driver site. */
export default function DriverLoginPage() {
  return (
    <WorkspaceLogin
      title="LIA Driver"
      subtitle="Sign in to drive with LIA"
      tagline="Deliver orders for local stores."
      accountTypes={DRIVER_ACCOUNTS}
      refusal="This sign-in is only for drivers. Customers sign in at customer.liamarketplace.com, and stores at store.liamarketplace.com."
      movedNote="Drivers now have their own address. Please sign in here."
      registerLabel="Apply to drive"
      onSignedIn={syncEmailVerification}
      wakes={DRIVER_SIGN_IN}
    />
  );
}
