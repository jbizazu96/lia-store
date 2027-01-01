import {httpsCallable} from "@/lib/serverFunctions";
import {functions} from "@/lib/firebase";
import {adminRead} from "@/services/admin/adminRead";
import type {SUPPORT_TOPICS, SupportChannel} from "@/config/supportStatus";

export type AccountSupportReason = typeof SUPPORT_TOPICS[number]["value"];

/** A conversation as administrators see it. */
export interface AccountSupportRequest {id: string; number: number | null; channel: SupportChannel; ownerId: string; ownerType: string; ownerName: string; ownerEmail: string; reason: string; message: string; status: string; createdAt: string | null; updatedAt: string | null; assignedTo: {uid: string; name: string; email: string} | null; adminResponse: {message: string; respondedAt: string | null} | null}
export interface AccountSupportMessage {id: string; visibility: "customer" | "internal"; senderType: string; senderName: string; message: string; createdAt: string | null}
export interface AdminConversation {request: AccountSupportRequest; messages: AccountSupportMessage[]}

/** Someone's own conversation with LIA. It is closed once LIA marks it as done. */
export interface OwnConversation {id: string; number: number | null; channel: SupportChannel; reason: string; closed: boolean; createdAt: string | null; updatedAt: string | null; lastMessage: {fromLia: boolean; text: string}}
export interface OwnConversationMessages {conversation: OwnConversation; messages: {id: string; fromLia: boolean; message: string; createdAt: string | null}[]}

async function call<T>(name: string, data: unknown = {}): Promise<T> {
  const result = await httpsCallable<unknown, T>(functions, name)(data);
  return result.data;
}

/** What LIA didn't finish yet, or the support history. */
export type OwnConversationsView = "open" | "history";

export const accountSupportClientService = {
  create: (input: {channel: SupportChannel; reason: AccountSupportReason; message: string}) => call<{success: boolean; requestId: string}>("createAccountSupportRequest", input),
  getOwnConversations: (view: OwnConversationsView, cursor?: string) => call<{conversations: OwnConversation[]; nextCursor: string | null}>("getAccountSupportConversations", {view, ...(cursor ? {cursor} : {})}),
  getOwnConversation: (requestId: string) => call<OwnConversationMessages>("getAccountSupportConversation", {requestId}),
  sendOwnMessage: (requestId: string, message: string) => call<{success: boolean}>("sendAccountSupportMessage", {requestId, message}),

  getConversation: adminRead<[requestId: string], AdminConversation>(call, "getAdminAccountSupportConversation", (requestId) => ({requestId})),
  /** `emailed` is false when an email was needed and couldn't be sent. */
  answer: (requestId: string, message: string) => call<{success: boolean; emailed: boolean}>("respondAdminAccountSupportRequest", {requestId, message}),
  setDone: (requestId: string, done: boolean) => call<{success: boolean}>("setAdminAccountSupportStatus", {requestId, done}),
  assignAdmin: (requestId: string, assigneeId: string) => call<{success: boolean}>("assignAdminAccountSupportRequest", {requestId, assigneeId}),
  getAssignees: adminRead<[], {assignees: Array<{uid: string; name: string; email: string}>}>(call, "getAdminSupportAssignees"),
  addInternalNote: (requestId: string, message: string) => call<{success: boolean}>("addAdminAccountSupportInternalNote", {requestId, message}),
};
