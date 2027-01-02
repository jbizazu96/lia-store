"use client";

import type {ReactNode} from "react";
import {usePathname} from "next/navigation";
import {CustomerBottomNavigation} from "@/components/customer/navigation/CustomerBottomNavigation";
import {useCart} from "@/context/CartContext";
import {CustomerFooter} from "./CustomerFooter";
import {CustomerHeader} from "./CustomerHeader";
import {CustomerMenu} from "./CustomerMenu";

/** The top, the menu and the footer around the customer site's pages. */
export function CustomerShell({children}: {children: ReactNode}) {
  const pathname = usePathname();
  const inStore = pathname.startsWith("/store/");
  /* The cart has its own button at the bottom of a phone. */
  const filledCart = useCart().items.length > 0 && pathname === "/cart";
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
      {!filledCart && <CustomerBottomNavigation phoneOnly />}
    </div>
  );
}
