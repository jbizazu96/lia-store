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
import Image from "next/image";
import Link from "next/link";
import {usePathname, useRouter} from "next/navigation";
import {Eye, Lock} from "lucide-react";
import {WorkspaceMobileBar} from "@/components/workspace/WorkspaceMobileBar";
import {WorkspaceSidebar, type WorkspaceSidebarItem} from "@/components/workspace/WorkspaceSidebar";
import {ADMIN_NAVIGATION} from "@/config/adminNavigation";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {AdminOverviewProvider, useAdminOverview} from "@/context/AdminOverviewContext";
import {useAdminUnreadCount} from "@/hooks/useAdminUnreadCount";
import {useCollapsedSidebar} from "@/hooks/useCollapsedSidebar";
import {requiredAdminPermission} from "@/services/admin/adminAccessRoutes";
import {wakeAdminPages} from "@/services/admin/adminHeadStart";
import {accountLogoutService} from "@/services/auth/customerLogoutService";

const MENU_ID = "admin-sidebar";

function AdminLogo({className}: {className: string}) {
  return (
    <span className={`flex shrink-0 items-center justify-center bg-white ${className}`}>
      <Image src="/brand/lia-logo-transparent-256.png" alt="" width={48} height={32} className="h-auto w-4/5 object-contain" />
    </span>
  );
}

function AdminFrame({children}: {children: React.ReactNode}) {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, toggleCollapsed] = useCollapsedSidebar("lia:admin-sidebar-collapsed");
  const {administrator, can, canWrite, isMaster} = useAdminAccess();
  const {overview} = useAdminOverview();
  const unreadCount = useAdminUnreadCount();
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const queue = overview?.reviewQueue;
  const badges: Record<string, {badgeCount?: number; badgeLabel: string}> = {
    "/notifications": {badgeCount: unreadCount, badgeLabel: "unread"},
    "/store-applications": {badgeCount: queue?.pendingStoreApplications, badgeLabel: "to review"},
    "/driver-applications": {badgeCount: queue?.pendingDriverApplications, badgeLabel: "to review"},
    "/deletion-requests": {badgeCount: queue?.pendingDeletionRequests, badgeLabel: "to review"},
    "/finance": {badgeCount: queue?.failedTransfers, badgeLabel: "failed transfers"},
  };
  const items: WorkspaceSidebarItem[] = ADMIN_NAVIGATION
    .filter(({permission}) => permission === "any" || (permission === "master" ? isMaster : can(permission)))
    .map((item) => ({...item, ...badges[item.href]}));

  /* Without Overview, the first page this administrator can work in is home. */
  const homeHref = (items.find((item) => item.href !== "/notifications") ?? items[0]).href;

  const requiredPermission = requiredAdminPermission(pathname);
  const hasAccess = requiredPermission === null ||
    (requiredPermission === "master" ? isMaster : can(requiredPermission));
  /* Overview only shows counts, so there is nothing to be limited from. */
  const isReadOnly = hasAccess && requiredPermission !== null && requiredPermission !== "master" &&
    requiredPermission !== "overview" && !canWrite(requiredPermission);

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

  const signOut = async () => {
    await accountLogoutService.logout();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 [&_a[href]]:cursor-pointer [&_button:not(:disabled)]:cursor-pointer [&_button:disabled]:cursor-not-allowed">
      <WorkspaceSidebar
        id={MENU_ID}
        label="Admin"
        title="LIA Admin"
        subtitle={<span className="truncate">{administrator.displayName || administrator.email}</span>}
        logo={<AdminLogo className="h-12 w-12 rounded-xl shadow-md shadow-orange-950/20" />}
        homeHref={homeHref}
        items={items}
        dense
        pathname={pathname}
        open={menuOpen}
        collapsed={collapsed}
        onClose={closeMenu}
        onToggleCollapsed={toggleCollapsed}
        onLogout={() => void signOut()}
      />

      <div className={`min-w-0 transition-[margin] duration-300 ease-out motion-reduce:transition-none ${collapsed ? "md:ml-20" : "md:ml-64"} print:ml-0`}>
        <WorkspaceMobileBar
          title="LIA Admin"
          logo={<AdminLogo className="h-9 w-9 rounded-lg" />}
          homeHref={homeHref}
          notificationsHref="/notifications"
          menuId={MENU_ID}
          unreadCount={unreadCount}
          menuOpen={menuOpen}
          onOpenMenu={() => setMenuOpen(true)}
        />

        <div className="mx-auto min-w-0 max-w-[96rem] overflow-x-clip p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6 md:px-8 md:pt-8">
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
