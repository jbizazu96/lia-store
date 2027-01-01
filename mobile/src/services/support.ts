import {doc, onSnapshot} from "@react-native-firebase/firestore";
import {callFunction, db} from "@/lib/firebase";

/* How LIA answers: in the chat, or by email. The customer chooses. */
export type SupportChannel = "chat" | "email";
export type SupportTopic = "account" | "orders" | "payments" | "delivery" | "technical" | "other";

/* Closed once LIA marks it as done; then it is in the history. */
export interface SupportConversation {
  id: string;
  number: number | null;
  channel: SupportChannel;
  reason: string;
  closed: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  lastMessage: {fromLia: boolean; text: string};
}

export interface SupportMessages {
  conversation: SupportConversation;
  messages: {id: string; fromLia: boolean; message: string; createdAt: string | null}[];
}

export type SupportView = "open" | "history";

export async function askSupport(channel: SupportChannel, reason: SupportTopic, message: string): Promise<string> {
  const {requestId} = await callFunction<{requestId: string}>(
    "createAccountSupportRequest", {channel, reason, message: message.trim()});
  return requestId;
}

export const getSupportConversations = (view: SupportView, cursor?: string) =>
  callFunction<{conversations: SupportConversation[]; nextCursor: string | null}>(
    "getAccountSupportConversations", {view, ...(cursor ? {cursor} : {})});

export const getSupportMessages = (requestId: string) =>
  callFunction<SupportMessages>("getAccountSupportConversation", {requestId});

export async function sendSupportMessage(requestId: string, message: string): Promise<void> {
  await callFunction("sendAccountSupportMessage", {requestId, message});
}

export interface SupportSignal {
  /* When the newest message was written, or 0. */
  messageAt: number;
  /* When LIA last finished the chat or opened it again, or 0. */
  changedAt: number;
}

const millis = (value: unknown): number =>
  (value as {toMillis?: () => number} | null | undefined)?.toMillis?.() ?? 0;

/* Follows a tiny document that says only when a chat has something new, never what. */
export function listenToSupport(requestId: string, onSignal: (signal: SupportSignal) => void): () => void {
  return onSnapshot(
    doc(db, "supportSignals", requestId),
    (snapshot) => {
      const data = snapshot.data();
      onSignal({messageAt: millis(data?.messageAt), changedAt: millis(data?.changedAt)});
    },
    (error) => console.warn("The chat can't follow new messages", error),
  );
}
