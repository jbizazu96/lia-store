"use client";

import Link from "next/link";
import {usePathname, useSearchParams} from "next/navigation";
import {BadgePercent, CircleHelp, Heart, House, Package, ShoppingBasket, UserRound, UtensilsCrossed, type LucideIcon} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import {useCustomerOrdersContext} from "@/context/CustomerOrdersContext";

interface MenuRow {
  name: string;
  href: string;
  icon: LucideIcon;
  /* What Home shows; empty for all of it. */
  show?: string;
  count?: number;
}

const SHOP: MenuRow[] = [
  {name: "Home", href: "/home", icon: House, show: ""},
  {name: "Groceries", href: "/home?show=groceries", icon: ShoppingBasket, show: "groceries"},
  {name: "Restaurants", href: "/home?show=restaurants", icon: UtensilsCrossed, show: "restaurants"},
  {name: "On sale", href: "/home?show=sale", icon: BadgePercent, show: "sale"},
];
const SAVED: MenuRow = {name: "Saved stores", href: "/home?show=saved", icon: Heart, show: "saved"};

/** The menu on the left of a computer's screen. `small` leaves only the icons. */
export function CustomerMenu({small}: {small: boolean}) {
  const pathname = usePathname();
  const params = useSearchParams();
  const {user} = useAuth();
  const {openOrderCount} = useCustomerOrdersContext();
  const shown = pathname === "/home" && !params.has("category") && !params.has("promotion") ? params.get("show") ?? "" : null;
  const word = small ? "sr-only" : "sr-only xl:not-sr-only";

  const row = ({name, href, icon: Icon, show, count = 0}: MenuRow) => {
    const current = show !== undefined ? show === shown : href === "/orders" && pathname.startsWith(href);
    return (
      <li key={name}>
        <Link href={href} title={name} aria-current={current ? "page" : undefined} className={`relative flex h-12 items-center gap-3.5 rounded-xl text-[15px] outline-none transition focus-visible:ring-2 focus-visible:ring-orange-600 ${small ? "justify-center" : "justify-center xl:justify-start xl:px-3.5"} ${current ? "bg-orange-50 font-semibold text-orange-800" : "font-medium text-slate-800 hover:bg-stone-100"}`}>
          <Icon className="h-[22px] w-[22px] shrink-0" strokeWidth={current ? 2.3 : 1.9} aria-hidden="true" />
          <span className={word}>{name}</span>
          {count > 0 && <span className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-700 px-1.5 text-xs font-bold text-white ${small ? "absolute right-1 top-1" : "absolute right-1 top-1 xl:static xl:ml-auto"}`}>{count}<span className="sr-only"> under way</span></span>}
        </Link>
      </li>
    );
  };

  return (
    <nav aria-label="LIA" className={`sticky top-[69px] hidden h-[calc(100dvh-69px)] shrink-0 flex-col justify-between overflow-y-auto px-3 py-4 md:flex ${small ? "w-[76px]" : "w-[76px] xl:w-56"}`}>
      <ul className="space-y-1">{[...SHOP, ...(user ? [SAVED] : [])].map(row)}</ul>
      <ul className="space-y-1 border-t border-slate-200/70 pt-3">
        {[
          {name: "Orders", href: "/orders", icon: Package, count: openOrderCount},
          {name: "Support", href: "/help?from=customer", icon: CircleHelp},
          {name: user ? "Account" : "Sign in", href: user ? "/profile" : "/login", icon: UserRound},
        ].map(row)}
      </ul>
    </nav>
  );
}
