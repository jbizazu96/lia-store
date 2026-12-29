import {auth, callFunction, errorCode} from "@/lib/firebase";
import {AccountError} from "@/services/account";
import {PHOTO_TYPES, uploadPhoto, type Photo} from "@/services/photo";

export type OrderHelpTopic = "late_delivery" | "missing_items" | "contact_support";

export interface OrderHelpRequest {
  reason: string;
  message: string;
  status: string;
  createdAt: string | null;
  adminResponse: {message: string; respondedAt: string | null} | null;
}

export async function getOrderHelp(orderId: string): Promise<OrderHelpRequest | null> {
  return (await callFunction<{request: OrderHelpRequest | null}>(
    "getCustomerOrderSupportRequest", {orderId})).request;
}

export async function askForOrderHelp(orderId: string, reason: OrderHelpTopic, message: string): Promise<void> {
  await callFunction("createCustomerOrderSupportRequest", {orderId, reason, message: message.trim()});
}

export type SupportTopic = "account" | "orders" | "payments" | "delivery" | "technical" | "other";

/* A question that isn't about one order. LIA answers by email. */
export async function contactSupport(reason: SupportTopic, message: string): Promise<void> {
  await callFunction("createAccountSupportRequest", {reason, message: message.trim()});
}

/*
 * Asks LIA to let this customer order from an area that is too far away. The
 * server calls it an Order Zone.
 */
export async function requestArea(input: {address: string; storeCity: string; storeId?: string}): Promise<void> {
  try {
    await callFunction("createCustomerOrderZoneRequest", {
      customerAddress: input.address.trim(),
      storeCity: input.storeCity.trim(),
      ...(input.storeId ? {storeId: input.storeId} : {}),
    });
  } catch (error) {
    if (errorCode(error) !== "functions/resource-exhausted") throw error;
    throw new AccountError("You can send 3 requests a day. Please try again tomorrow.");
  }
}

export type RefundReason =
  | "missing_items" | "incorrect_items" | "damaged_items" | "quality_issue"
  | "delivery_failed" | "pickup_failed" | "duplicate_charge" | "other";

export interface RefundClaim {
  reason: RefundReason;
  description: string;
  status: string;
  createdAt: string | null;
  decisionReason: string | null;
  decisionAt: string | null;
  refundStatus: string | null;
  refundCompletedAt: string | null;
  hasPhotoEvidence: boolean;
}

export async function getRefundClaim(orderId: string): Promise<RefundClaim | null> {
  return (await callFunction<{claim: RefundClaim | null}>("getCustomerRefundClaim", {orderId})).claim;
}

/* The server reserves a private place for the photo, then we put it there. */
async function uploadEvidence(orderId: string, reason: RefundReason, photo: Photo): Promise<string> {
  const {uploadId, storagePath} = await callFunction<{uploadId: string; storagePath: string}>(
    "beginCustomerRefundClaimEvidenceUpload",
    {orderId, reason, contentType: photo.contentType, extension: PHOTO_TYPES[photo.contentType], size: photo.size},
  );
  await uploadPhoto(storagePath, photo, {
    customerId: auth.currentUser?.uid ?? "",
    orderId,
    evidenceUploadId: uploadId,
    processingType: "refund-claim-evidence",
  });
  return uploadId;
}

/* A request for LIA to review. It never moves money by itself. */
export async function requestRefund(
  orderId: string,
  reason: RefundReason,
  description: string,
  photo: Photo | null,
): Promise<void> {
  const evidenceUploadId = photo ? await uploadEvidence(orderId, reason, photo) : undefined;
  await callFunction("createCustomerRefundClaim", {
    orderId,
    reason,
    description: description.trim(),
    ...(evidenceUploadId ? {evidenceUploadId} : {}),
  });
}
