import {groupCallables} from "../groupCallables";
import {getAdminDeliveryProof, getAdminOrder, getAdminOrders} from "../adminOrderOperations";
import {getAdminOrderSupportRequest, respondAdminOrderSupportRequest} from "../adminOrderSupport";
import {getAdminRefundClaim, getAdminRefundClaims, decideAdminRefundClaim} from "../adminRefundClaims";

export const adminOrders = groupCallables({
  getAdminDeliveryProof,
  getAdminOrder,
  getAdminOrders,
  getAdminOrderSupportRequest,
  respondAdminOrderSupportRequest,
  getAdminRefundClaim,
  getAdminRefundClaims,
  decideAdminRefundClaim,
});
