import {groupCallables} from "../groupCallables";
import {
  getDriverWorkspaceEntry,
  getDriverWorkspaceSummary,
  getDriverWorkspacePayments,
  getDriverWorkspaceEarnings,
  submitDriverDocumentReplacement,
  updateDriverWorkspaceProfile,
} from "../driverWorkspace";

export const driverWorkspace = groupCallables({
  getDriverWorkspaceEntry,
  getDriverWorkspaceSummary,
  getDriverWorkspacePayments,
  getDriverWorkspaceEarnings,
  submitDriverDocumentReplacement,
  updateDriverWorkspaceProfile,
});
