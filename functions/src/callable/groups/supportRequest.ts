import {groupCallables} from "../groupCallables";
import {createAccountSupportRequest, createPublicSupportRequest, getAccountSupportConversation, getAccountSupportConversations, sendAccountSupportMessage} from "../accountSupport";
import {createCustomerOrderZoneRequest} from "../orderZoneRequests";

export const supportRequest = groupCallables({
  createAccountSupportRequest,
  createPublicSupportRequest,
  createCustomerOrderZoneRequest,
  getAccountSupportConversations,
  getAccountSupportConversation,
  sendAccountSupportMessage,
});
