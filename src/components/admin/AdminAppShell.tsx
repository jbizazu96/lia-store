"use client";

/*
|--------------------------------------------------------------------------
| Admin App Shell
|--------------------------------------------------------------------------
|
| The menu and frame around every admin page. Hiding a menu item is only a
| convenience: each admin function checks the administrator's permission.
|
*/

import {useCallback, useEffect, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter} from "next/navigation";
import {Eye, Lock} from "lucide-react";
import {AdminSearchDialog} from "@/components/admin/shell/AdminSearchDialog";
import {AdminSidebar, type AdminBadge} from "@/components/admin/shell/AdminSidebar";
import {AdminTopBar} from "@/components/admin/shell/AdminTopBar";
import {ADMIN_NOTIFICATIONS, isAdminGroup, visibleAdminMenu} from "@/config/adminNavigation";
import {REQUEST_TYPES} from "@/config/requestTypes";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {AdminOverviewProvider, useAdminOverview} from "@/context/AdminOverviewContext";
import {useAdminUnreadCount} from "@/hooks/useAdminUnreadCount";
import {useCollapsedSidebar} from "@/hooks/useCollapsedSidebar";
import {mayOpen, requiredAdminPermission} from "@/services/admin/adminAccessRoutes";
import {wakeAdminPages} from "@/services/admin/adminHeadStart";
import {accountLogoutService} from "@/services/auth/customerLogoutService";

const MENU_ID = "admin-sidebar";

function AdminFrame({children}: {children: React.ReactNode}) {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, toggleCollapsed] = useCollapsedSidebar("lia:admin-sidebar-collapsed");
  const {administrator, can, canWrite, isMaster} = useAdminAccess();
  const {overview} = useAdminOverview();
  const unreadCount = useAdminUnreadCount();
  const [searching, setSearching] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const queue = overview?.reviewQueue;
  const waiting = (count: number | undefined, label = "to review"): AdminBadge => ({count: count ?? 0, label});
  const badges = {
    "/store-applications": waiting(queue?.pendingStoreApplications),
    "/driver-applications": waiting(queue?.pendingDriverApplications),
    "/customers": waiting(queue?.areaRequests, "to answer"),
    "/requests": waiting(queue && REQUEST_TYPES.reduce((sum, type) => sum + (can(type.permission) ? queue[type.queue] : 0), 0), "to answer"),
    "/finance": waiting(queue && queue.failedTransfers + queue.failedRefunds, "failed payments"),
  };
  const menu = visibleAdminMenu((permission) => mayOpen(permission === "any" ? null : permission, {isMaster, can}));

  /* Without Home, the first page this administrator can work in is home. */
  const first = menu[0];
  const homeHref = !first ? ADMIN_NOTIFICATIONS.href : isAdminGroup(first) ? first.pages[0].href : first.href;

  const requiredPermission = requiredAdminPermission(pathname);
  const hasAccess = mayOpen(requiredPermission, {isMaster, can});
  /* Overview and the list of requests only show things, so there is nothing to be limited from. */
  const isReadOnly = hasAccess && requiredPermission !== null && requiredPermission !== "master" &&
    requiredPermission !== "overview" && requiredPermission !== "requests" && !canWrite(requiredPermission);

  useEffect(() => {
    if (pathname === "/" && homeHref !== "/") router.replace(homeHref);
  }, [homeHref, pathname, router]);

  /* The pages this administrator may open, so that the next one answers quickly. */
  useEffect(() => {
    const wake = () => {
      if (document.visibilityState === "visible") wakeAdminPages({can, isMaster});
    };
    wake();
    document.addEventListener("visibilitychange", wake);
    return () => document.removeEventListener("visibilitychange", wake);
  }, [can, isMaster, pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
      event.preventDefault();
      setSearching(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const signOut = async () => {
    await accountLogoutService.logout();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 [&_a[href]]:cursor-pointer [&_button:not(:disabled)]:cursor-pointer [&_button:disabled]:cursor-not-allowed">
      <AdminSidebar
        id={MENU_ID}
        menu={menu}
        badges={badges}
        homeHref={homeHref}
        pathname={pathname}
        administrator={administrator}
        open={menuOpen}
        /* The slide-in menu on phones is always the full one. */
        collapsed={collapsed && !menuOpen}
        onClose={closeMenu}
        onLogout={() => void signOut()}
      />

      <div className={`min-w-0 transition-[margin] duration-300 ease-out motion-reduce:transition-none ${collapsed ? "md:ml-[5.5rem]" : "md:ml-[16.75rem]"} print:ml-0 print:transition-none`}>
        <AdminTopBar
          pathname={pathname}
          homeHref={homeHref}
          menuId={MENU_ID}
          menuOpen={menuOpen}
          collapsed={collapsed}
          unreadCount={unreadCount}
          onOpenMenu={() => setMenuOpen(true)}
          onToggleCollapsed={toggleCollapsed}
          onSearch={() => setSearching(true)}
        />

        <div className="mx-auto min-w-0 max-w-[96rem] overflow-x-clip p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6 md:px-8">
          {hasAccess ? (
            <>
              {isReadOnly && (
                <p className="mb-5 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
                  <Eye aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500" />
                  <span><strong className="font-semibold text-slate-900">View only.</strong> Ask the master admin if you need to make changes here.</span>
                </p>
              )}
              <div className={isReadOnly ? "[&_button:not([data-admin-read-action])]:hidden [&_button.text-left]:!flex" : ""}>{children}</div>
            </>
          ) : (
            <section className="mx-auto mt-10 max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 text-center sm:mt-16 sm:p-8">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                <Lock aria-hidden="true" className="h-6 w-6" />
              </span>
              <h1 className="mt-4 text-xl font-bold tracking-tight">You don’t have access to this page</h1>
              <p className="mt-2 text-sm leading-6 text-slate-600">Ask the master admin to add it to your account.</p>
              <Link href={homeHref} className="mt-6 flex h-12 items-center justify-center rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white outline-none transition-colors hover:bg-orange-700 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2">
                Go to a page you can open
              </Link>
            </section>
          )}
        </div>
      </div>

      {searching && <AdminSearchDialog menu={menu} onClose={() => setSearching(false)} />}
    </div>
  );
}

export function AdminAppShell({children}: {children: React.ReactNode}) {
  return (
    <AdminOverviewProvider>
      <AdminFrame>{children}</AdminFrame>
    </AdminOverviewProvider>
  );
}
