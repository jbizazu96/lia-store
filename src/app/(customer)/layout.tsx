"use client";

import {usePathname} from "next/navigation";
import {
  RoleGuard,
} from "@/components/auth/RoleGuard";
import {useAuth} from "@/context/AuthContext";
import {
  CustomerOrdersProvider,
} from "@/context/CustomerOrdersContext";
import { CustomerOfflineNotice } from "@/components/customer/ui/CustomerOfflineNotice";
import {CustomerPushPermissionPrompt} from "@/components/customer/CustomerPushPermissionPrompt";
import {CustomerTermsGate} from "@/components/customer/legal/CustomerTermsGate";
import {BrandedLoader} from "@/components/ui/BrandedLoader";

/* Anyone can look at these and fill a cart. Checkout, and every other page here, needs an account. */
const OPEN_PAGES = /^\/(home|search|store|product|cart)(\/|$)/;

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const {user, loading} = useAuth();
  const open = OPEN_PAGES.test(usePathname());

  const page = (
    <CustomerOrdersProvider>
      <CustomerOfflineNotice />
      <CustomerPushPermissionPrompt />
      {children}
    </CustomerOrdersProvider>
  );

  /* The pages read who is signed in as they open, so wait until that is known. */
  if (open && loading) return <BrandedLoader message="Loading LIA" />;
  if (open && !user) return page;

  return (
    <RoleGuard
      allowedAccountTypes={[
        "customer",
      ]}
    >
      <CustomerTermsGate>{page}</CustomerTermsGate>
    </RoleGuard>
  );
}
