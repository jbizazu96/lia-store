"use client";

import type {ReactNode} from "react";
import {usePathname} from "next/navigation";
import {CustomerBottomNavigation} from "@/components/customer/navigation/CustomerBottomNavigation";
import {CustomerFooter} from "./CustomerFooter";
import {CustomerHeader} from "./CustomerHeader";
import {CustomerMenu} from "./CustomerMenu";

/** The top, the menu and the footer around the customer site's pages. */
export function CustomerShell({children}: {children: ReactNode}) {
  const pathname = usePathname();
  const inStore = pathname.startsWith("/store/");
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <CustomerHeader inStore={inStore} onHome={pathname === "/home"} />
      <div className="flex">
        <CustomerMenu small={inStore} />
        <div className="min-w-0 flex-1">
          <main className="min-h-[70vh]">{children}</main>
          <CustomerFooter />
        </div>
      </div>
      <CustomerBottomNavigation phoneOnly />
    </div>
  );
}
