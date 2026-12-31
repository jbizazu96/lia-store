"use client";

import type {ReactNode} from "react";
import {HeadStart} from "@/components/auth/HeadStart";
import {RoleGuard} from "@/components/auth/RoleGuard";
import {DriverApplicationProvider} from "@/components/driver/onboarding/DriverApplicationProvider";
import {startDriverPage} from "@/services/driver/driverHeadStart";

/** Applying to drive: the list of steps and a page for each one. */
export default function DriverOnboardingLayout({children}: {children: ReactNode}) {
  return (
    <HeadStart start={startDriverPage}>
      <RoleGuard allowedAccountTypes={["driver"]}>
        <DriverApplicationProvider>{children}</DriverApplicationProvider>
      </RoleGuard>
    </HeadStart>
  );
}
