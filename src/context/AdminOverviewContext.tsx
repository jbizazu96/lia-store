"use client";

import {createContext, useCallback, useContext, useEffect, useState} from "react";
import {usePathname} from "next/navigation";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminWorkspaceOverview} from "@/types/adminWorkspace";

interface AdminOverviewContextValue {
  overview: AdminWorkspaceOverview | null;
  error: string;
  reload: () => void;
}

const AdminOverviewContext = createContext<AdminOverviewContextValue | null>(null);

/** One set of review counts for both the menu badges and the Overview page. */
export function AdminOverviewProvider({children}: {children: React.ReactNode}) {
  const pathname = usePathname();
  const {can} = useAdminAccess();
  const allowed = can("overview");
  const [overview, setOverview] = useState<AdminWorkspaceOverview | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(() => {
    if (!allowed) return;
    void adminWorkspaceClientService.getOverview()
      .then((result) => {
        setOverview(result);
        setError("");
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "Unable to load the review queue.");
      });
  }, [allowed]);

  /* Decisions made on one page should show in the counts on the next. */
  useEffect(() => reload(), [pathname, reload]);

  useEffect(() => {
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [reload]);

  return <AdminOverviewContext.Provider value={{overview, error, reload}}>{children}</AdminOverviewContext.Provider>;
}

export function useAdminOverview(): AdminOverviewContextValue {
  const context = useContext(AdminOverviewContext);
  if (!context) throw new Error("useAdminOverview must be used inside AdminOverviewProvider.");
  return context;
}
