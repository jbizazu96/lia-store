import {groupCallables} from "../groupCallables";
import {
  getAdminAccountSupportConversation,
  respondAdminAccountSupportRequest,
  assignAdminAccountSupportRequest,
  getAdminSupportAssignees,
  addAdminAccountSupportInternalNote,
  setAdminAccountSupportStatus,
} from "../accountSupport";
import {getAdminRequests} from "../adminRequests";

export const adminSupport = groupCallables({
  getAdminAccountSupportConversation,
  respondAdminAccountSupportRequest,
  assignAdminAccountSupportRequest,
  getAdminSupportAssignees,
  addAdminAccountSupportInternalNote,
  setAdminAccountSupportStatus,
  getAdminRequests,
});
