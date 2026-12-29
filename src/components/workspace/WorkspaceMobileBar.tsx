import Link from "next/link";
import {Bell, Menu} from "lucide-react";
import type {ReactNode} from "react";
import {BrandCurve} from "@/components/workspace/BrandCurve";

export interface WorkspaceMobileBarState {
  homeHref: string;
  unreadCount: number;
  menuOpen: boolean;
  onOpenMenu: () => void;
}

interface WorkspaceMobileBarProps extends WorkspaceMobileBarState {
  title: string;
  logo: ReactNode;
  notificationsHref: string;
  /** The id of the menu this bar opens. */
  menuId: string;
}

const buttonClass = "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white";

/** Phone only. Wider screens always show the menu, so they need no bar. */
export function WorkspaceMobileBar({title, logo, homeHref, notificationsHref, menuId, unreadCount, menuOpen, onOpenMenu}: WorkspaceMobileBarProps) {
  return (
    <header className="sticky top-0 z-40 overflow-hidden bg-orange-700 pt-[env(safe-area-inset-top)] text-white print:hidden md:hidden">
      <BrandCurve />
      <div className="relative flex h-16 items-center gap-1 px-2">
        <button type="button" onClick={onOpenMenu} aria-label="Open menu" aria-expanded={menuOpen} aria-controls={menuId} className={buttonClass}>
          <Menu className="h-6 w-6" />
        </button>
        <Link href={homeHref} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl py-1 outline-none focus-visible:ring-2 focus-visible:ring-white">
          {logo}
          <span className="truncate font-semibold">{title}</span>
        </Link>
        <Link href={notificationsHref} aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"} className={buttonClass}>
          <Bell className="h-6 w-6" />
          {unreadCount > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-bold tabular-nums text-orange-700">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
