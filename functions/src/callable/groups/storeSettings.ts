import {groupCallables} from "../groupCallables";
import {getStoreOwnerContracts, getStoreOwnerContractPreview} from "../storeContracts";
import {
  getStoreWorkspaceSettings,
  getStoreSettingsAudit,
  saveStoreWorkspaceSchedule,
  saveStoreWorkspaceSettings,
} from "../storeWorkspace";

export const storeSettings = groupCallables({
  getStoreWorkspaceSettings,
  getStoreSettingsAudit,
  saveStoreWorkspaceSchedule,
  saveStoreWorkspaceSettings,
  getStoreOwnerContracts,
  getStoreOwnerContractPreview,
});
