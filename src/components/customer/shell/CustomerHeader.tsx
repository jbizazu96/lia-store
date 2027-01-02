"use client";

import {useState, type FormEvent} from "react";
import Image from "next/image";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {Bell, ChevronDown, MapPin, Search, ShoppingCart} from "lucide-react";
import {CartLink} from "@/components/customer/cart/CartSide";
import {HomeWayToOrder} from "@/components/customer/home/HomeWayToOrder";
import {useAuth} from "@/context/AuthContext";
import {useCart} from "@/context/CartContext";
import {useCustomerAddress} from "@/context/CustomerAddressContext";
import {useNotifications} from "@/context/NotificationContext";
import {signInLink} from "@/services/auth/nextPage";

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-orange-600";
const short = (count: number) => count > 99 ? "99+" : String(count);

function SearchBox({className}: {className: string}) {
  const router = useRouter();
  const [words, setWords] = useState("");
  const search = (event: FormEvent) => {
    event.preventDefault();
    router.push(words.trim() ? `/search?q=${encodeURIComponent(words.trim())}` : "/search");
  };
  return (
    <form role="search" onSubmit={search} className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-600" aria-hidden="true" />
      <input type="search" enterKeyHint="search" value={words} onChange={(event) => setWords(event.target.value)} aria-label="Search LIA" placeholder="Search stores, food and products" className={`h-11 w-full rounded-full bg-stone-100 pl-12 pr-4 text-[15px] text-slate-900 transition placeholder:text-slate-600 hover:bg-stone-200/70 focus:bg-white ${ring}`} />
    </form>
  );
}

/** On a phone a store has its own search instead. Delivery or pickup is chosen on Home, and in each store. */
export function CustomerHeader({inStore, onHome}: {inStore: boolean; onHome: boolean}) {
  const router = useRouter();
  const {user} = useAuth();
  const {itemCount} = useCart();
  const {unreadCount} = useNotifications();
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
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="flex h-14 items-center gap-3 px-4 md:h-[68px] md:gap-4 md:px-5">
        <Link href="/home" aria-label="LIA, Home" className={`hidden shrink-0 rounded-lg md:block ${ring}`}>
          <Image src="/brand/lia-logo-transparent-256.png" alt="" width={56} height={56} className="h-14 w-14 object-contain" priority />
        </Link>
        <SearchBox className="hidden min-w-0 flex-1 md:block" />
        {addressButton("mr-auto flex h-10 bg-stone-200/70 px-3.5 text-[15px] md:hidden")}
        {addressButton("hidden h-11 max-w-60 shrink-0 bg-stone-200/70 px-4 text-sm transition hover:bg-stone-200 md:flex")}
        {onHome && <HomeWayToOrder className="hidden w-48 shrink-0 lg:grid" />}
        {user ? (
          <Link href="/notifications" aria-label={unreadCount ? `Notifications, ${unreadCount} new` : "Notifications"} className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-stone-200/70 text-slate-900 transition hover:bg-stone-200 ${ring}`}>
            <Bell className="h-[22px] w-[22px]" aria-hidden="true" />
            {unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-orange-700 px-1 text-[11px] font-bold text-white ring-2 ring-white">{short(unreadCount)}</span>}
          </Link>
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
