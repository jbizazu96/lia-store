"use client";

import {Suspense} from "react";
import {usePathname} from "next/navigation";
import {
  RoleGuard,
} from "@/components/auth/RoleGuard";
import {useAuth} from "@/context/AuthContext";
import {CustomerAddressProvider} from "@/context/CustomerAddressContext";
import {
  CustomerOrdersProvider,
} from "@/context/CustomerOrdersContext";
import { CustomerOfflineNotice } from "@/components/customer/ui/CustomerOfflineNotice";
import {CustomerPushPermissionPrompt} from "@/components/customer/CustomerPushPermissionPrompt";
import {CartSide} from "@/components/customer/cart/CartSide";
import {NotificationSide} from "@/components/customer/notifications/NotificationSide";
import {HasSidePanels} from "@/components/customer/ui/SidePanel";
import {CustomerShell} from "@/components/customer/shell/CustomerShell";
import {CustomerTermsGate} from "@/components/customer/legal/CustomerTermsGate";
import {BrandedLoader} from "@/components/ui/BrandedLoader";

/* Anyone can look at these and fill a cart. Checkout, and every other page here, needs an account. */
const OPEN_PAGES = /^\/(home|search|store|product|cart)(\/|$)/;

/* The redesigned pages (step 10). The others still draw their own top and bottom. */
const IN_SHELL = /^\/(home|search|cart|store\/[^/]+|product\/[^/]+|orders(\/[^/]+)?)$/;

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const {user, loading} = useAuth();
  const pathname = usePathname();
  const open = OPEN_PAGES.test(pathname);

  const page = (
    <CustomerOrdersProvider>
      <CustomerOfflineNotice />
      <CustomerPushPermissionPrompt />
      {/* Starts again for another account. */}
      <CustomerAddressProvider key={user?.uid ?? "guest"}>
        <HasSidePanels value>
          {IN_SHELL.test(pathname) ? <CustomerShell>{children}</CustomerShell> : children}
          <Suspense><CartSide /><NotificationSide /></Suspense>
        </HasSidePanels>
      </CustomerAddressProvider>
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
