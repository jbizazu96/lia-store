import {groupCallables} from "../groupCallables";
import {getAdminFinanceOverview, getAdminMoneyRecords, getAdminLiaFinanceReport} from "../adminFinancialOperations";
import {getAdminDailyFinanceReports, runAdminDailyFinancialReconciliation} from "../adminOperations";
import {getAdminPlatformReport} from "../adminPlatformReports";

export const adminReports = groupCallables({
  getAdminFinanceOverview,
  getAdminMoneyRecords,
  getAdminLiaFinanceReport,
  getAdminPlatformReport,
  getAdminDailyFinanceReports,
  runAdminDailyFinancialReconciliation,
});
