import {groupCallables} from "../groupCallables";
import {getAdminAuditLogs} from "../adminAuditLogs";
import {getAdminOperationsOverview, retryAdminFailedJob, searchAdminWorkspace} from "../adminOperations";
import {getAdminWorkspaceEntry, getAdminWorkspaceOverview} from "../adminWorkspace";

export const adminOperations = groupCallables({
  getAdminWorkspaceEntry,
  getAdminWorkspaceOverview,
  getAdminOperationsOverview,
  retryAdminFailedJob,
  searchAdminWorkspace,
  getAdminAuditLogs,
});
