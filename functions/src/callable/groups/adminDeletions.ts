import {groupCallables} from "../groupCallables";
import {
  decideAdminAccountDeletionRequest,
  getAdminAccountDeletionRequest,
  getAdminAccountDeletionRequests,
  retryAdminAccountDeletionRequest,
  reinstateAdminAccountDeletionRequest,
} from "../adminAccountDeletion";

export const adminDeletions = groupCallables({
  decideAdminAccountDeletionRequest,
  getAdminAccountDeletionRequest,
  getAdminAccountDeletionRequests,
  retryAdminAccountDeletionRequest,
  reinstateAdminAccountDeletionRequest,
});
