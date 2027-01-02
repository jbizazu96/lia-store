"use client";

import Image from "next/image";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {Bell, ChevronDown, MapPin, ShoppingCart} from "lucide-react";
import {CartLink} from "@/components/customer/cart/CartSide";
import {HomeWayToOrder} from "@/components/customer/home/HomeWayToOrder";
import {SearchBox} from "@/components/customer/search/SearchBox";
import {useAuth} from "@/context/AuthContext";
import {useCart} from "@/context/CartContext";
import {useCustomerAddress} from "@/context/CustomerAddressContext";
import {SideLink} from "@/components/customer/ui/SidePanel";
import {useUnreadNotifications} from "@/hooks/useUnreadNotifications";
import {signInLink} from "@/services/auth/nextPage";

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-orange-600";
const short = (count: number) => count > 99 ? "99+" : String(count);

/** On a phone a store has its own search instead. Delivery or pickup is chosen on Home and the search page, and in each store. */
export function CustomerHeader({inStore, choosesWay}: {inStore: boolean; choosesWay: boolean}) {
  const router = useRouter();
  const {user} = useAuth();
  const {itemCount} = useCart();
  const unreadCount = useUnreadNotifications();
  const {address, ready, change} = useCustomerAddress();
  const place = address?.street || (ready ? "Add your address" : "…");

  const addressButton = (className: string) => (
    <button type="button" onClick={change} aria-label={address ? `Delivery address: ${address.street}. Change it` : "Add your delivery address"} className={`min-w-0 items-center gap-1.5 rounded-full text-left font-semibold text-slate-900 ${ring} ${className}`}>
      <MapPin className="h-[18px] w-[18px] shrink-0 text-orange-700" aria-hidden="true" />
      <span className="truncate">{place}</span>
      <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
    </button>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-xl has-[[data-search-open]]:z-50">
      <div className="flex h-14 items-center gap-3 px-4 md:h-[68px] md:gap-4 md:px-5">
        {/* As wide as the menu below it, so that the search starts where the page does. */}
        <div className={`hidden shrink-0 md:block ${inStore ? "" : "xl:w-[204px]"}`}>
          <Link href="/home" aria-label="LIA, Home" className={`block w-14 rounded-lg ${ring}`}>
            <Image src="/brand/lia-logo-transparent-256.png" alt="" width={56} height={56} className="h-14 w-14 object-contain" priority />
          </Link>
        </div>
        <SearchBox className="relative hidden min-w-0 flex-1 md:block" />
        {addressButton("mr-auto flex h-10 bg-stone-200/70 px-3.5 text-[15px] md:hidden")}
        {addressButton("hidden h-11 max-w-60 shrink-0 bg-stone-200/70 px-4 text-sm transition hover:bg-stone-200 md:flex")}
        {choosesWay && <HomeWayToOrder className="hidden w-48 shrink-0 lg:grid" />}
        {user ? (
          <SideLink side="notifications" aria-label={unreadCount ? `Notifications, ${unreadCount} new` : "Notifications"} className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-stone-200/70 text-slate-900 transition hover:bg-stone-200 ${ring}`}>
            <Bell className="h-[22px] w-[22px]" aria-hidden="true" />
            {unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-orange-700 px-1 text-[11px] font-bold text-white ring-2 ring-white">{short(unreadCount)}</span>}
          </SideLink>
        ) : (
          <button type="button" onClick={() => router.push(signInLink())} className={`h-10 shrink-0 rounded-full bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-700 md:h-11 md:px-5 ${ring}`}>Sign in</button>
        )}
        <CartLink aria-label={`Cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}`} className={`hidden h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-bold transition md:flex ${ring} ${itemCount ? "bg-orange-700 text-white hover:bg-orange-800" : "bg-stone-200/70 text-slate-900 hover:bg-stone-200"}`}>
          <ShoppingCart className="h-5 w-5" aria-hidden="true" />
          {short(itemCount)}
        </CartLink>
      </div>
      {!inStore && <SearchBox className="mx-4 mb-3 md:hidden" />}
    </header>
  );
}
