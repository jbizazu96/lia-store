import {groupCallables} from "../groupCallables";
import {
  getAdminAccountSupportRequests,
  getAdminAccountSupportConversation,
  respondAdminAccountSupportRequest,
  assignAdminAccountSupportRequest,
  getAdminSupportAssignees,
  addAdminAccountSupportInternalNote,
} from "../accountSupport";

export const adminSupport = groupCallables({
  getAdminAccountSupportRequests,
  getAdminAccountSupportConversation,
  respondAdminAccountSupportRequest,
  assignAdminAccountSupportRequest,
  getAdminSupportAssignees,
  addAdminAccountSupportInternalNote,
});
