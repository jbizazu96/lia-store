import {groupCallables} from "../groupCallables";
import {createAccountSupportRequest, createPublicSupportRequest} from "../accountSupport";
import {createCustomerOrderZoneRequest} from "../orderZoneRequests";

export const supportRequest = groupCallables({
  createAccountSupportRequest,
  createPublicSupportRequest,
  createCustomerOrderZoneRequest,
});
