import Image from "next/image";
import Link from "next/link";
import {Bell, ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, Search} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {ADMIN_NOTIFICATIONS, adminPlace} from "@/config/adminNavigation";

interface AdminTopBarProps {
  pathname: string;
  homeHref: string;
  menuId: string;
  menuOpen: boolean;
  collapsed: boolean;
  unreadCount: number;
  onOpenMenu: () => void;
  onToggleCollapsed: () => void;
  onSearch: () => void;
}

const iconButton = `relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-white hover:text-slate-900 ${focusRing}`;

/** Above every admin page: the menu button, where you are, the search and the bell. */
export function AdminTopBar({pathname, homeHref, menuId, menuOpen, collapsed, unreadCount, onOpenMenu, onToggleCollapsed, onSearch}: AdminTopBarProps) {
  const place = adminPlace(pathname);
  const onNotifications = place?.page === ADMIN_NOTIFICATIONS;
  const shortcut = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K";
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-slate-50/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl print:hidden">
      <div className="mx-auto flex h-16 max-w-[96rem] items-center gap-1 px-2 sm:px-4 md:gap-2 md:px-6">
        <button type="button" onClick={onOpenMenu} aria-label="Open menu" aria-expanded={menuOpen} aria-controls={menuId} className={`${iconButton} md:hidden`}><Menu aria-hidden="true" className="h-6 w-6" /></button>
        <button type="button" onClick={onToggleCollapsed} aria-label={collapsed ? "Expand menu" : "Shrink menu"} title={collapsed ? "Expand menu" : "Shrink menu"} aria-expanded={!collapsed} aria-controls={menuId} className={`${iconButton} hidden md:flex`}><ToggleIcon aria-hidden="true" className="h-5 w-5" /></button>

        {/* Phones have no room for more than the page's own title. */}
        <Link href={homeHref} aria-label="LIA Admin home" className={`mr-auto flex min-w-0 items-center gap-2.5 rounded-xl py-1 pr-2 sm:hidden ${focusRing}`}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white"><Image src="/brand/lia-logo-transparent-256.png" alt="" width={40} height={27} className="h-auto w-4/5 object-contain" /></span>
          <span className="truncate font-bold tracking-tight text-slate-900">LIA Admin</span>
        </Link>

        <nav aria-label="Where you are" className="hidden min-w-0 flex-1 items-center gap-1.5 text-sm sm:flex">
          {place?.group && <><span className="shrink-0 text-slate-500">{place.group}</span><ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400" /></>}
          {place && <Link href={place.page.href} className={`truncate rounded-md py-2 font-semibold text-slate-900 hover:text-orange-700 ${focusRing}`}>{place.page.name}</Link>}
        </nav>

        <button type="button" onClick={onSearch} aria-label="Search" aria-keyshortcuts="Meta+K Control+K" className={`flex h-11 w-11 shrink-0 items-center justify-center gap-2.5 rounded-xl text-slate-600 transition-colors hover:bg-white hover:text-slate-900 sm:w-56 sm:justify-start sm:border sm:border-slate-200 sm:bg-white sm:px-3.5 sm:text-slate-500 sm:hover:border-slate-300 lg:w-72 ${focusRing}`}>
          <Search aria-hidden="true" className="h-5 w-5 shrink-0 sm:h-4 sm:w-4" />
          <span className="hidden flex-1 text-left text-sm sm:block">Search</span>
          <kbd className="hidden rounded-md bg-slate-100 px-1.5 py-0.5 font-sans text-xs font-medium text-slate-500 md:block">{shortcut}</kbd>
        </button>

        <Link href={ADMIN_NOTIFICATIONS.href} title="Notifications" aria-current={onNotifications ? "page" : undefined} aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"} className={`${iconButton} ${onNotifications ? "!bg-orange-100 !text-orange-700" : ""}`}>
          <Bell aria-hidden="true" className="h-[22px] w-[22px]" />
          {unreadCount > 0 && <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-slate-50 bg-red-600 px-1 text-[11px] font-bold leading-none tabular-nums text-white">{unreadCount > 99 ? "99+" : unreadCount}</span>}
        </Link>
      </div>
    </header>
  );
}
