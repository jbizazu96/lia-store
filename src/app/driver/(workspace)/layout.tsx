"use client";

import {HeadStart} from "@/components/auth/HeadStart";
import {DriverAppShell} from "@/components/driver/DriverAppShell";
import {startDriverPage} from "@/services/driver/driverHeadStart";

export default function DriverWorkspaceLayout({children}: {children: React.ReactNode}) {
  return <HeadStart start={startDriverPage}><DriverAppShell>{children}</DriverAppShell></HeadStart>;
}
