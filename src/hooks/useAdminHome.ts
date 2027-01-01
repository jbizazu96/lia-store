import {useCallback, useEffect, useState} from "react";
import {adminWorkspaceClientService as workspace} from "@/services/admin/adminWorkspaceClientService";
import type {AdminHome, AdminPlatformReport} from "@/types/adminWorkspace";

export const HOME_DAYS = 7;

/** The orders under way and the last days, for the admin's Home. Loads again when someone comes back to the page. */
export function useAdminHome(seesReport: boolean) {
  const [home, setHome] = useState<AdminHome | null>(null);
  const [homeFailed, setHomeFailed] = useState(false);
  const [report, setReport] = useState<AdminPlatformReport | null>(null);
  const [reportFailed, setReportFailed] = useState(false);

  const loadHome = useCallback(() => workspace.getHome().then((result) => {
    setHome(result);
    setHomeFailed(false);
  }).catch((error) => {
    console.error("Failed to load the orders under way:", error);
    setHomeFailed(true);
  }), []);
  const loadReport = useCallback(() => workspace.getPlatformReport(HOME_DAYS).then((result) => {
    setReport(result);
    setReportFailed(false);
  }).catch((error) => {
    console.error("Failed to load the last days:", error);
    setReportFailed(true);
  }), []);

  useEffect(() => {
    queueMicrotask(() => {
      setHome((shown) => shown ?? workspace.getHome.last());
      setReport((shown) => shown ?? (seesReport ? workspace.getPlatformReport.last(HOME_DAYS) : null));
    });
    void loadHome();
    if (seesReport) void loadReport();
    const refresh = () => void loadHome();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [loadHome, loadReport, seesReport]);

  return {home, homeFailed, loadHome, report, reportFailed, loadReport};
}
