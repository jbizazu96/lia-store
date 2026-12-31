import {groupCallables} from "../groupCallables";
import {
  getStoreWorkspaceDashboard,
  getStoreWorkspaceFinancials,
  getStoreWorkspaceAnalytics,
  getStoreWorkspacePayouts,
} from "../storeWorkspace";

export const storeReports = groupCallables({
  getStoreWorkspaceDashboard,
  getStoreWorkspaceFinancials,
  getStoreWorkspaceAnalytics,
  getStoreWorkspacePayouts,
});
