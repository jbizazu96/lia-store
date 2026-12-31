"use client";
/* eslint-disable react-hooks/set-state-in-effect -- trying again intentionally starts from the loading state */

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {doc, onSnapshot} from "firebase/firestore";
import {Bell, House, UserRound, Wallet} from "lucide-react";
import { accountLogoutService } from "@/services/auth/customerLogoutService";
import {
  driverWorkspaceClientService,
  DriverWorkspaceClientError,
} from "@/services/driver/driverWorkspaceClientService";
import {loadDriverPages, wakeDriverPage} from "@/services/driver/driverHeadStart";
import { BrandedLoader } from "@/components/ui/BrandedLoader";
import {LogoTile} from "@/components/auth/AuthPage";
import {DriverTabBar} from "@/components/driver/DriverTabBar";
import {WorkspaceSidebar, type WorkspaceSidebarItem} from "@/components/workspace/WorkspaceSidebar";
import {useCollapsedSidebar} from "@/hooks/useCollapsedSidebar";
import {useUnreadNotifications} from "@/hooks/useUnreadNotifications";
import {auth, db} from "@/lib/firebase";

export function DriverAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [collapsed, toggleCollapsed] = useCollapsedSidebar("lia:driver-sidebar-collapsed");
  const unreadCount = useUnreadNotifications();
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setError("");
    setReady(false);
    driverWorkspaceClientService.getSummary()
      .then((summary) => {
        if (!active) return;
        setFirstName(summary.firstName);
        setReady(true);
        loadDriverPages();
      })
      .catch((reason: unknown) => {
        if (
          reason instanceof DriverWorkspaceClientError &&
          (reason.status === 401 || reason.status === 403)
        ) {
          router.replace("/login");
          return;
        }

        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to load the driver workspace."
          );
        }
      });
    return () => { active = false; };
  }, [retryKey, router]);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;
    return onSnapshot(doc(db, "driverWorkspaceStatuses", user.uid), (snapshot) => {
      const status = snapshot.data();
      if (snapshot.exists() && (status?.isApproved !== true || status?.status !== "approved")) {
        router.replace("/pending-approval");
      }
    });
  }, [router]);

  useEffect(() => {
    if (ready) wakeDriverPage(pathname);
  }, [pathname, ready]);

  /*
   * Signing out clears the Firebase session before navigating away, so a
   * protected driver route cannot remain available from browser history.
   */
  const handleLogout = async () => {
    await accountLogoutService.logout();
    router.replace("/login");
  };

  if (error) {
    return <main className="mx-auto flex min-h-screen max-w-lg items-center p-6"><section className="w-full rounded-2xl border border-red-100 bg-white p-6 shadow-sm"><h1 className="text-xl font-bold text-slate-900">Unable to load the driver app</h1><p className="mt-2 text-sm text-slate-600">{error}</p><button type="button" onClick={() => setRetryKey((current) => current + 1)} className="mt-5 rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white">Try again</button></section></main>;
  }

  if (!ready) return <BrandedLoader message="Loading driver app" />;

  /* Documents and the small pages belong to Account. */
  const menuPath = pathname === "/documents" || pathname.startsWith("/settings/") ? "/settings" : pathname;
  const items: WorkspaceSidebarItem[] = [
    {name: "Home", href: "/dashboard", icon: House, section: "Driver"},
    {name: "Earnings", href: "/payments", icon: Wallet, section: "Driver"},
    {name: "Alerts", href: "/notifications", icon: Bell, section: "Driver", badgeCount: unreadCount, badgeLabel: "unread"},
    {name: "Account", href: "/settings", icon: UserRound, section: "Driver"},
  ];

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      {/* Phones have the bar at the bottom instead, so the menu never slides in. */}
      <WorkspaceSidebar
        id="driver-sidebar"
        label="Driver"
        title="LIA Driver"
        subtitle={<span className="truncate">{firstName}</span>}
        logo={<LogoTile className="h-12 w-12 rounded-xl" />}
        homeHref="/dashboard"
        items={items}
        pathname={menuPath}
        open={false}
        collapsed={collapsed}
        onClose={() => undefined}
        onToggleCollapsed={toggleCollapsed}
        onLogout={() => void handleLogout()}
      />
      <main className={`min-w-0 p-4 pb-32 transition-[margin] duration-300 ease-out motion-reduce:transition-none sm:p-6 sm:pb-32 md:p-8 ${collapsed ? "md:ml-20" : "md:ml-64"} ${pathname === "/dashboard" ? "" : "pt-[calc(1.5rem+env(safe-area-inset-top))]"}`}>
        {children}
      </main>
      <DriverTabBar items={items} pathname={menuPath} />
    </div>
  );
}
