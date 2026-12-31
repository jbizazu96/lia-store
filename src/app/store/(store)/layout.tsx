/*
|--------------------------------------------------------------------------
| Store layout
|--------------------------------------------------------------------------
|
|
*/
"use client";
/* eslint-disable @next/next/no-img-element -- the store logo can be a processing URL not supported by the optimizer */
/* eslint-disable react-hooks/set-state-in-effect -- route, viewport, auth, and subscription effects intentionally synchronize shell state */

import { useAuth } from "@/context/AuthContext";
import { useCallback, useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  DollarSign,
  BarChart3,
  Settings,
  Bell,
  Tag,
} from "lucide-react";
import { notificationService } from "@/services/notification/notificationService";
import { listenForNotificationMutations } from "@/services/notification/notificationSync";
import {
  StoreWorkspaceProvider,
  useStoreWorkspace,
} from "@/context/StoreWorkspaceContext";
import {
  RoleGuard,
} from "@/components/auth/RoleGuard";
import {customerLogoutService} from "@/services/auth/customerLogoutService";
import {auth} from "@/lib/firebase";
import {useStoreWording} from "@/hooks/useStoreWording";
import {HeadStart} from "@/components/auth/HeadStart";
import {StoreMobileBar} from "@/components/store/StoreMobileBar";
import {StoreSidebar} from "@/components/store/StoreSidebar";
import type {WorkspaceSidebarItem} from "@/components/workspace/WorkspaceSidebar";
import {useCollapsedSidebar} from "@/hooks/useCollapsedSidebar";
import {startStorePage, wakeStorePages} from "@/services/store/storeHeadStart";

interface StoreData {
  id: string;
  name: string;
  logoUrl?: string;
  isApproved: boolean;
  isActive: boolean;
}

function StoreLayoutContent({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [storeData, setStoreData] = useState<StoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarCollapsed, toggleSidebarCollapsed] = useCollapsedSidebar("lia:store-sidebar-collapsed");
  const { user } = useAuth();
  const {entry, loading: workspaceLoading, error: workspaceError, refresh: refreshWorkspace} = useStoreWorkspace();
  const wording = useStoreWording();
  
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  // ✅ State for pending orders count
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  // Close the phone menu after navigating.
  useEffect(() => setSidebarOpen(false), [pathname]);

  /* New order and stock notifications also refresh the matching data. */
  useEffect(() => {
    if (!user) return;
    return notificationService.listenForRecentUnread(
      user.uid,
      (notifications) => {
        /* Saved links start with /store. */
        if (notifications.some((notification) => notification.deepLink?.startsWith("/store/store-orders"))) {
          void refreshWorkspace();
        }
        if (notifications.some((notification) => notification.type === "inventory")) {
          window.dispatchEvent(new Event("lia:store-inventory-changed"));
        }
      },
      (error) => console.error("Failed to load store notifications:", error),
    );
  }, [refreshWorkspace, user]);

  useEffect(() => {
    if (!user) return;
    try {
      return notificationService.listenForUnreadCount(user.uid, setUnreadNotificationCount, (error) => {
        console.error("Failed to count store notifications:", error);
      });
    } catch (error) {
      console.error("Failed to start the store notification count:", error);
    }
  }, [user]);

  /* Reading or deleting on the notifications page updates the unread count too. */
  useEffect(() => listenForNotificationMutations("user", () => {
    const uid = auth.currentUser?.uid;
    if (uid) void notificationService.getUnreadCount(uid).then(setUnreadNotificationCount).catch((error) => console.error("Failed to count store notifications:", error));
  }), []);

  useEffect(() => setPendingOrdersCount(entry?.pendingOrderCount ?? 0), [entry?.pendingOrderCount]);

  // Navigation items with dynamic badge
  const allNavItems: WorkspaceSidebarItem[] = [
    { name: "Dashboard", icon: LayoutDashboard, href: "/dashboard", section: "Manage" },
    { name: "Orders", icon: ShoppingBag, href: "/store-orders", section: "Manage", badgeCount: pendingOrdersCount, badgeLabel: "active" },
    { name: wording.catalog, icon: Package, href: "/products", section: "Manage" },
    { name: "Promotions", icon: Tag, href: "/promotions", section: "Manage" },
    { name: "Notifications", icon: Bell, href: "/notifications", section: "Manage", badgeCount: unreadNotificationCount, badgeLabel: "unread" },
    { name: "Earnings", icon: DollarSign, href: "/earnings", section: "Performance" },
    { name: "Analytics", icon: BarChart3, href: "/analytics", section: "Performance" },
    { name: "Settings", icon: Settings, href: "/settings", section: "Account" },
  ];
  const navItems = entry?.access.role === "staff"
    ? allNavItems.filter((item) =>
      item.href === "/notifications" ||
      (item.href === "/store-orders" && Boolean(entry.access.permissions.orders)) ||
      (["/products", "/promotions"].includes(item.href) && Boolean(entry.access.permissions.products)),
    )
    : allNavItems;
  const homeHref = navItems[0].href;

  // Route from the shared workspace entry; child hooks reuse the same result.
  useEffect(() => {
    if (workspaceLoading) return;
    if (!user) { router.replace("/login"); return; }
    if (!entry?.hasStore || !entry.store) { router.replace("/onboarding/owner"); return; }
    const data = entry.store;
    if (!data.onboardingCompleted) { router.replace(`/onboarding/${data.onboardingStep || "owner"}`); return; }
    if (!data.isApproved) { router.replace("/pending-approval"); return; }
    if (entry.access.role === "staff") {
      const allowed = pathname.startsWith("/notifications") ||
        (pathname.startsWith("/store-orders") && Boolean(entry.access.permissions.orders)) ||
        (/^\/(products|promotions)(\/|$)/.test(pathname) && Boolean(entry.access.permissions.products));
      if (!allowed) {
        router.replace(entry.access.permissions.orders ? "/store-orders" : "/products");
        return;
      }
      if (entry.access.permissions.products === "read" && /^\/products\/(add|[^/]+)$/.test(pathname)) {
        router.replace("/products");
        return;
      }
    }
    setStoreData({id: data.id, name: data.name, logoUrl: data.logoUrl, isApproved: true, isActive: data.isActive});
    setLoading(false);
  }, [entry, pathname, router, user, workspaceLoading]);

  /* Get the other pages ready, and again when someone comes back after a while. */
  const access = entry?.access;
  useEffect(() => {
    if (loading || !access) return;
    const wake = () => {
      if (document.visibilityState === "visible") wakeStorePages(pathname, access);
    };
    wake();
    document.addEventListener("visibilitychange", wake);
    return () => document.removeEventListener("visibilitychange", wake);
  }, [access, loading, pathname]);

  // Handle logout
  const handleLogout = async () => {
    await customerLogoutService.logout();
    router.replace("/login");
  };

  // ✅ Branded Loading Screen with Logo and Orbit
  if (workspaceError && !workspaceLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6"><div className="max-w-md rounded-xl border border-red-100 bg-white p-8 text-center shadow-sm"><p className="font-semibold text-gray-800">{workspaceError}</p><button type="button" onClick={() => void refreshWorkspace()} className="mt-4 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white">Try again</button></div></div>;
  }

  if (loading || workspaceLoading || entry?.store?.isApproved === false) {
    return (
      <div className="min-h-screen bg-white flex flex-col justify-center items-center relative overflow-hidden">
        {/* Ambient Glows (Soft Yellow accents on white background) */}
        <div className="absolute top-0 right-0 h-[500px] w-[500px] rounded-full bg-yellow-400/5 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 h-[400px] w-[400px] rounded-full bg-blue-500/5 blur-[100px] pointer-events-none" />

        {/* Centered Loader */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center justify-center p-8 relative z-10"
        >
          {/* Logo Orbiting Container */}
          <div className="relative w-28 h-28 mb-8 flex items-center justify-center">
            {/* Dotted Orbit Ring */}
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border-2 border-dashed border-yellow-400/30"
            />
            
            {/* Inner Ring */}
            <motion.div 
              animate={{ rotate: -360 }}
              transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
              className="absolute inset-2 rounded-full border border-yellow-400/10"
            />
            
            {/* Rotating glowing dots */}
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0"
            >
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-yellow-400 shadow-[0_0_15px_rgba(234,179,8,0.8)]" />
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-2 h-2 rounded-full bg-yellow-400/40" />
              <div className="absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-yellow-400/40" />
              <div className="absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-yellow-400/40" />
            </motion.div>

            {/* Central Logo Image */}
            <div className="relative w-16 h-16 z-10 bg-white/80 backdrop-blur-md rounded-full border-2 border-yellow-400/50 shadow-[0_0_30px_rgba(234,179,8,0.15)] flex items-center justify-center overflow-hidden">
              <img 
                src="/icon/icon-192.png"
                alt="LIA Logo" 
                className="w-12 h-12 object-contain" 
              />
            </div>
          </div>

          {/* Loading Text */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="text-center"
          >
            <h3 className="text-lg font-medium text-gray-600 mb-1 tracking-wide opacity-100">
              Loading your store
            </h3>
            <div className="flex items-center justify-center gap-1 mt-2">
              {/* Dot 1 */}
              <motion.span 
                initial={{ opacity: 0.5 }} 
                animate={{ opacity: [0.5, 1, 0.5] }} 
                transition={{ duration: 1.5, repeat: Infinity, delay: 0 }} 
                className="w-1.5 h-1.5 rounded-full bg-yellow-400"
              />
              
              {/* Dot 2 */}
              <motion.span 
                initial={{ opacity: 0.5 }} 
                animate={{ opacity: [0.5, 1, 0.5] }} 
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }} 
                className="w-1.5 h-1.5 rounded-full bg-yellow-400"
              />
              
              {/* Dot 3 */}
              <motion.span 
                initial={{ opacity: 0.5 }} 
                animate={{ opacity: [0.5, 1, 0.5] }} 
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.6 }} 
                className="w-1.5 h-1.5 rounded-full bg-yellow-400"
              />
            </div>
          </motion.div>
          
        </motion.div>
      </div>
    );
  }

  const storeName = storeData?.name || `My ${wording.Business}`;

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <StoreSidebar
        storeName={storeName}
        homeHref={homeHref}
        logoUrl={storeData?.logoUrl}
        isLive={Boolean(storeData?.isActive)}
        items={navItems}
        pathname={pathname}
        open={sidebarOpen}
        collapsed={sidebarCollapsed}
        onClose={closeSidebar}
        onToggleCollapsed={toggleSidebarCollapsed}
        onLogout={() => void handleLogout()}
      />

      {/* Main Content */}
      <div className={`min-w-0 flex-1 transition-[margin] duration-300 ease-out motion-reduce:transition-none ${sidebarCollapsed ? "md:ml-20" : "md:ml-64"} print:ml-0`}>
        <StoreMobileBar
          storeName={storeName}
          logoUrl={storeData?.logoUrl}
          homeHref={homeHref}
          unreadCount={unreadNotificationCount}
          menuOpen={sidebarOpen}
          onOpenMenu={() => setSidebarOpen(true)}
        />

        {/* Page Content */}
        <div className="min-w-0 max-w-full p-4 sm:p-6 md:pt-8">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <HeadStart start={startStorePage}>
      <RoleGuard
        allowedAccountTypes={[
          "store_owner",
          "store_staff",
        ]}
      >
        <StoreWorkspaceProvider>
          <StoreLayoutContent>
            {children}
          </StoreLayoutContent>
        </StoreWorkspaceProvider>
      </RoleGuard>
    </HeadStart>
  );
}
