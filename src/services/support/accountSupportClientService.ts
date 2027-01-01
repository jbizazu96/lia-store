import {httpsCallable} from "@/lib/serverFunctions";
import {functions} from "@/lib/firebase";
import {adminRead} from "@/services/admin/adminRead";

export type AccountSupportReason = "account" | "orders" | "payments" | "delivery" | "technical" | "other";
export interface AccountSupportRequest {id: string; ownerId: string; ownerType: string; ownerName: string; ownerEmail: string; reason: string; message: string; status: string; createdAt: string | null; updatedAt: string | null; assignedTo: {uid: string; name: string; email: string} | null; adminResponse: {message: string; respondedAt: string | null} | null}
export interface AccountSupportMessage {id: string; visibility: "customer" | "internal"; senderType: string; senderName: string; message: string; createdAt: string | null}

async function call<T>(name: string, data: unknown = {}): Promise<T> {
  const result = await httpsCallable<unknown, T>(functions, name)(data);
  return result.data;
}

export const accountSupportClientService = {
  create: (input: {reason: AccountSupportReason; message: string}) => call<{success: boolean; requestId: string}>("createAccountSupportRequest", input),
  listAdmin: adminRead<[status?: string, cursor?: string], {requests: AccountSupportRequest[]; nextCursor: string | null}>(call, "getAdminAccountSupportRequests", (status = "all", cursor) => ({status, ...(cursor ? {cursor} : {})})),
  respondAdmin: (input: {requestId: string; message: string; status: "in_review" | "responded" | "resolved"}) => call<{success: boolean; emailed: boolean}>("respondAdminAccountSupportRequest", input),
  getConversation: (requestId: string) => call<{request: AccountSupportRequest; messages: AccountSupportMessage[]}>("getAdminAccountSupportConversation", {requestId}),
  assignAdmin: (requestId: string, assigneeId: string) => call<{success: boolean}>("assignAdminAccountSupportRequest", {requestId, assigneeId}),
  getAssignees: adminRead<[], {assignees: Array<{uid: string; name: string; email: string}>}>(call, "getAdminSupportAssignees"),
  addInternalNote: (requestId: string, message: string) => call<{success: boolean}>("addAdminAccountSupportInternalNote", {requestId, message}),
};
