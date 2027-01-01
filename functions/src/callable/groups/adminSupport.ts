import {groupCallables} from "../groupCallables";
import {
  getAdminAccountSupportRequests,
  getAdminAccountSupportConversation,
  respondAdminAccountSupportRequest,
  assignAdminAccountSupportRequest,
  getAdminSupportAssignees,
  addAdminAccountSupportInternalNote,
  setAdminAccountSupportStatus,
} from "../accountSupport";
import {getAdminRequests} from "../adminRequests";

export const adminSupport = groupCallables({
  getAdminAccountSupportRequests,
  getAdminAccountSupportConversation,
  respondAdminAccountSupportRequest,
  assignAdminAccountSupportRequest,
  getAdminSupportAssignees,
  addAdminAccountSupportInternalNote,
  setAdminAccountSupportStatus,
  getAdminRequests,
});
