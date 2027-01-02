"use client";

/*
|--------------------------------------------------------------------------
| Customer Bottom Navigation
|--------------------------------------------------------------------------
|
| The customer app has its primary destinations and Support. This glass navigation is
| deliberately floating, keeping page content visible behind it while giving
| mobile customers a consistent way to move between those destinations.
|
*/

import Link from "next/link";
import {
  CircleHelp,
  House,
  Package,
  ShoppingCart,
  UserRound,
} from "lucide-react";
import {
  usePathname,
} from "next/navigation";
import {CartLink} from "@/components/customer/cart/CartSide";
import {useCart} from "@/context/CartContext";
import {
  useCustomerOrdersContext,
} from "@/context/CustomerOrdersContext";

const navigationItems = [
  {
    label: "Home",
    href: "/home",
    icon: House,
    matches: (pathname: string) => pathname === "/home",
  },
  {
    label: "Orders",
    href: "/orders",
    icon: Package,
    matches: (pathname: string) => pathname.startsWith("/orders"),
  },
  {
    label: "Support",
    href: "/help?from=customer",
    icon: CircleHelp,
    matches: (pathname: string) => pathname.startsWith("/help") || pathname.startsWith("/contact-support"),
  },
  {
    label: "Profile",
    href: "/profile",
    icon: UserRound,
    matches: (pathname: string) => pathname.startsWith("/profile"),
  },
] as const;

/** `phoneOnly` for pages with the menu on the left on larger screens. */
export function CustomerBottomNavigation({phoneOnly = false}: {phoneOnly?: boolean}) {
  const pathname = usePathname();
  const {
    openOrderCount,
  } = useCustomerOrdersContext();
  const {itemCount} = useCart();
  const glass = "border border-white/70 bg-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_16px_40px_rgba(15,23,42,0.16)] backdrop-blur-[24px] backdrop-saturate-[1.8]";

  return (
    <div className={`safe-area-fixed-bottom fixed inset-x-4 z-40 mx-auto flex max-w-md items-center gap-2.5 ${phoneOnly ? "md:hidden" : ""}`}>
    <nav aria-label="Customer navigation" className={`min-w-0 flex-1 rounded-[30px] p-1.5 ${glass}`}>
      <div className="grid grid-cols-4 gap-1">
        {navigationItems.map((item) => {
          const active = item.matches(pathname);
          const Icon = item.icon;
          const showOrderBadge =
            item.href === "/orders" &&
            openOrderCount > 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={
                "relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-[23px] border px-2 py-1.5 text-[11px] font-bold transition " +
                (active
                  ? "border-white/80 bg-white/65 text-orange-700 shadow-[0_4px_16px_rgba(15,23,42,0.08)]"
                  : "border-transparent text-gray-700 hover:bg-white/45 hover:text-gray-950")
              }
            >
              <span className="relative">
                <Icon className="h-5 w-5" strokeWidth={2.4} />
                {showOrderBadge && (
                  <span className="absolute -right-3 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-700 px-1 text-[9px] font-extrabold text-white shadow-sm">
                    {openOrderCount > 99 ? "99+" : openOrderCount}
                  </span>
                )}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
    {/* Apart from the menu, and only once there is something in it, as in the app. */}
    {itemCount > 0 && (
      <CartLink aria-label={`Cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}`} className="relative flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full bg-orange-700 text-white shadow-[0_16px_40px_rgba(15,23,42,0.28)] transition hover:bg-orange-800">
        <ShoppingCart className="h-6 w-6" aria-hidden="true" />
        <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-white px-1 text-xs font-bold text-orange-800 shadow-md">{itemCount > 99 ? "99+" : itemCount}</span>
      </CartLink>
    )}
    </div>
  );
}
