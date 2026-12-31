import {groupCallables} from "../groupCallables";
import {
  getDriverWorkspaceEntry,
  getDriverWorkspaceSummary,
  getDriverWorkspacePayments,
  submitDriverDocumentReplacement,
  updateDriverWorkspaceProfile,
} from "../driverWorkspace";

export const driverWorkspace = groupCallables({
  getDriverWorkspaceEntry,
  getDriverWorkspaceSummary,
  getDriverWorkspacePayments,
  submitDriverDocumentReplacement,
  updateDriverWorkspaceProfile,
});
