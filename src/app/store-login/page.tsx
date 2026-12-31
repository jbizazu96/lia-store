"use client";

import {WorkspaceLogin} from "@/components/auth/WorkspaceLogin";
import type {AccountType} from "@/components/auth/RoleGuard";
import {syncEmailVerification} from "@/services/auth/syncEmailVerification";
import {STORE_SIGN_IN} from "@/services/store/storeHeadStart";

const STORE_ACCOUNTS: AccountType[] = ["store_owner", "store_staff"];

/** Shown at /login on the store site. */
export default function StoreLoginPage() {
  return (
    <WorkspaceLogin
      title="LIA Store"
      subtitle="Sign in to run your store"
      tagline="For grocery stores and restaurants on LIA."
      accountTypes={STORE_ACCOUNTS}
      refusal="This sign-in is only for stores and restaurants. Customers sign in at customer.liamarketplace.com, and drivers at driver.liamarketplace.com."
      movedNote="Stores and restaurants now have their own address. Please sign in here."
      registerLabel="Open a store on LIA"
      onSignedIn={syncEmailVerification}
      wakes={STORE_SIGN_IN}
    />
  );
}
