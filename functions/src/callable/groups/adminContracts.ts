import {groupCallables} from "../groupCallables";
import {
  deleteAdminStoreContract,
  finalizeAdminStoreContractUpload,
  getAdminStoreContractPreview,
  getAdminStoreContracts,
  prepareAdminStoreContractUpload,
} from "../storeContracts";

export const adminContracts = groupCallables({
  deleteAdminStoreContract,
  finalizeAdminStoreContractUpload,
  getAdminStoreContractPreview,
  getAdminStoreContracts,
  prepareAdminStoreContractUpload,
});
