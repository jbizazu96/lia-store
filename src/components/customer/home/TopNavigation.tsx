"use client";

import { useNotifications } from "@/context/NotificationContext";
import Link from "next/link";
import {Bell, ChevronDown, ShoppingCart} from "lucide-react";
import Image from "next/image";
import {useAuth} from "@/context/AuthContext";
import {useCart} from "@/context/CartContext";
import { useRouter } from "next/navigation";

interface TopNavigationProps {
  deliveryAddress?: string;
  onDeliveryAddressClick?: () => void;
}

export function TopNavigation({
  deliveryAddress,
  onDeliveryAddressClick,
}: TopNavigationProps) {
  const {itemCount} = useCart();
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-40 border-b border-white/70 bg-white/65 pt-[env(safe-area-inset-top)] shadow-[inset_0_-1px_0_rgba(255,255,255,0.5),0_8px_24px_-22px_rgba(15,23,42,0.5)] backdrop-blur-[22px] backdrop-saturate-[1.7]">
      <div className="mx-auto max-w-2xl px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {/* Logo */}
            <Link href="/home" className="shrink-0">
            <div className="relative h-8 w-12">
              <Image
                src="/brand/lia-logo-transparent-256.png"
                alt="LIA"
                fill
                sizes="48px"
                className="object-contain"
              />
            </div>
            </Link>

            <button
              type="button"
              onClick={onDeliveryAddressClick}
              className="flex min-w-0 items-center gap-1 rounded-lg py-1 text-left transition hover:text-orange-600"
              aria-label={
                deliveryAddress
                  ? "Change delivery address"
                  : "Add a delivery address"
              }
            >
              <span className="truncate text-sm font-bold text-gray-800">
                {deliveryAddress || "Add delivery address"}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" />
            </button>
          </div>

          {/* Navigation and Support live in the floating bottom bar. */}
          <div className="ml-2 flex shrink-0 items-center gap-1">
            {!user && <Link href="/login" className="inline-flex h-10 items-center rounded-xl bg-orange-600 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-orange-700">Sign in</Link>}

            {/* Notifications */}
            {user && <button
              onClick={() => router.push("/notifications")}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-black/[0.05] bg-white shadow-sm transition hover:border-orange-200"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5 text-gray-600" />

              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                  {unreadCount > 99
                    ? "99+"
                    : unreadCount}
                </span>
              )}
            </button>}

            {/* Cart */}
            <Link 
              href="/cart" 
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-black/[0.05] bg-white shadow-sm transition hover:border-orange-200"
              aria-label="Cart"
            >
              <ShoppingCart className="w-5 h-5 text-gray-600" />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-4 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
