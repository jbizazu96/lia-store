import {groupCallables} from "../groupCallables";
import {getCustomerDeliveryProof} from "../customerDeliveryProof";
import {getCustomerStoreReview, submitCustomerStoreReview} from "../customerStoreReviews";
import {createCustomerOrderSupportRequest, getCustomerOrderSupportRequest} from "../orderSupport";
import {
  beginCustomerRefundClaimEvidenceUpload,
  createCustomerRefundClaim,
  getCustomerRefundClaim,
} from "../refundClaims";

export const orderHelp = groupCallables({
  createCustomerOrderSupportRequest,
  getCustomerOrderSupportRequest,
  beginCustomerRefundClaimEvidenceUpload,
  createCustomerRefundClaim,
  getCustomerRefundClaim,
  getCustomerStoreReview,
  submitCustomerStoreReview,
  getCustomerDeliveryProof,
});
