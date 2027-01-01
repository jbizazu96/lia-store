import {useCallback, useEffect, useState} from "react";
import {useOrdersUnderWay} from "@/hooks/useOrdersUnderWay";
import {adminWorkspaceClientService as workspace} from "@/services/admin/adminWorkspaceClientService";
import type {AdminPlatformReport} from "@/types/adminWorkspace";

export const HOME_DAYS = 7;

/** The orders under way and the last days, for the admin's Home. */
export function useAdminHome(seesReport: boolean) {
  const orders = useOrdersUnderWay();
  const [report, setReport] = useState<AdminPlatformReport | null>(null);
  const [reportFailed, setReportFailed] = useState(false);

  const loadReport = useCallback(() => workspace.getPlatformReport(HOME_DAYS).then((result) => {
    setReport(result);
    setReportFailed(false);
  }).catch((error) => {
    console.error("Failed to load the last days:", error);
    setReportFailed(true);
  }), []);

  useEffect(() => {
    if (!seesReport) return;
    queueMicrotask(() => setReport((shown) => shown ?? workspace.getPlatformReport.last(HOME_DAYS)));
    void loadReport();
  }, [loadReport, seesReport]);

  return {...orders, report, reportFailed, loadReport};
}
