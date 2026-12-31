"use client";

import {HeadStart} from "@/components/auth/HeadStart";
import {RoleGuard} from "@/components/auth/RoleGuard";
import {ApplicationStatus} from "@/components/driver/onboarding/ApplicationStatus";
import {startDriverPage} from "@/services/driver/driverHeadStart";

export default function DriverPendingApprovalPage() {
  return <HeadStart start={startDriverPage}><RoleGuard allowedAccountTypes={["driver"]}><ApplicationStatus /></RoleGuard></HeadStart>;
}
