import {groupCallables} from "../groupCallables";
import {
  getAdminStoreApplications,
  getAdminDriverApplications,
  getAdminStoreApplication,
  getAdminDriverApplication,
  decideAdminApplicationDocument,
  decideAdminApplication,
  setAdminDriverApprovedRadius,
  setAdminStoreApproval,
  setAdminDriverApproval,
  setAdminStoreSuspension,
  setAdminDriverSuspension,
  activateAdminStore,
  setAdminStoreKind,
} from "../adminWorkspace";

export const adminApplications = groupCallables({
  getAdminStoreApplications,
  getAdminDriverApplications,
  getAdminStoreApplication,
  getAdminDriverApplication,
  decideAdminApplicationDocument,
  decideAdminApplication,
  setAdminDriverApprovedRadius,
  setAdminStoreApproval,
  setAdminDriverApproval,
  setAdminStoreSuspension,
  setAdminDriverSuspension,
  activateAdminStore,
  setAdminStoreKind,
});
