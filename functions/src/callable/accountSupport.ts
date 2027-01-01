import * as admin from "firebase-admin";
import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {requireAdminPermission} from "../admin/adminAuthorizationService";
import {writeAdminAuditLog} from "../admin/adminAuditLogService";
import {cursorDocument, listRows} from "../admin/adminLists";
import {enforceCallableAbuseProtection} from "../security/callableAbuseProtection";
import {notifyActiveAdministrators} from "../admin/adminNotificationService";
import {notificationService} from "../services/notificationService";
import {enqueueEmail} from "../email/emailQueueService";
import {supportChannel, supportNumber, supportNumbers, takeSupportNumbers} from "../common/supportRequests";
import {supportReplyEmail} from "../email/emailTemplates";

if (admin.apps.length === 0) admin.initializeApp();
const db = getFirestore("default");
const reasons = new Set(["account", "orders", "payments", "delivery", "technical", "other"]);
/** A conversation waits for LIA in these, and "updatedAt" is since when. */
export const WAITING_SUPPORT = ["open", "in_review"];
const MESSAGES_SHOWN = 200;
type Data = Record<string, unknown>;
const record = (value: unknown): Data => value && typeof value === "object" && !Array.isArray(value) ? value as Data : {};
const text = (value: unknown): string => typeof value === "string" ? value.trim() : "";
const timestamp = (value: unknown): string | null => value && typeof value === "object" && "toDate" in value && typeof value.toDate === "function" ? value.toDate().toISOString() : null;

/** Where someone reads the answers on their own site or in the app. Website visitors have no such page. */
function supportPage(ownerType: string, requestId: string): string | null {
  const chat = `chat=${encodeURIComponent(requestId)}`;
  if (ownerType === "driver") return `/driver/settings/help?${chat}`;
  if (ownerType === "store") return `/store/settings?section=support&${chat}`;
  return ownerType === "customer" ? `/contact-support?${chat}` : null;
}
const FINISHED = "This chat is finished. Start a new one if you still need help.";
const conversationId = (value: unknown): string => {
  const id = text(value);
  if (!id || id.includes("/")) throw new HttpsError("invalid-argument", "Support request is required.");
  return id;
};
const lastMessage = (from: "owner" | "lia", message: string) => ({from, text: message.slice(0, 200)});

/*
 * Tells an open chat that there is a new message. It holds only times, because
 * the browser reads it directly; the messages themselves come from callables.
 */
function signalMessage(batch: FirebaseFirestore.WriteBatch | FirebaseFirestore.Transaction, requestId: string, ownerId: string): void {
  (batch as FirebaseFirestore.WriteBatch).set(db.collection("supportSignals").doc(requestId), {ownerId, messageAt: FieldValue.serverTimestamp()}, {merge: true});
}

/* Tells it that LIA finished the chat, or opened it again. */
function signalChange(transaction: FirebaseFirestore.Transaction, requestId: string, ownerId: string): void {
  transaction.set(db.collection("supportSignals").doc(requestId), {ownerId, changedAt: FieldValue.serverTimestamp()}, {merge: true});
}

function mapRequest(id: string, data: Data) {
  const response = record(data.adminResponse);
  const assigned = record(data.assignedTo);
  return {id, number: supportNumber(data), channel: supportChannel(data), ownerId: text(data.ownerId), ownerType: text(data.ownerType), ownerName: text(data.ownerName), ownerEmail: text(data.ownerEmail), reason: text(data.reason), message: text(data.message), status: text(data.status) || "open", createdAt: timestamp(data.createdAt), updatedAt: timestamp(data.updatedAt), assignedTo: text(assigned.uid) ? {uid: text(assigned.uid), name: text(assigned.name), email: text(assigned.email)} : null, adminResponse: text(response.message) ? {message: text(response.message), respondedAt: timestamp(response.respondedAt)} : null};
}

async function createRequestWithInitialMessage(data: Data): Promise<{requestId: string; number: number}> {
  const reference = db.collection("accountSupportRequests").doc();
  const number = await db.runTransaction(async (transaction) => {
    const next = await takeSupportNumbers(db, transaction, 1);
    transaction.create(reference, {...data, number: next, status: "open", lastMessage: lastMessage("owner", text(data.message)), createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()});
    if (data.channel === "chat") signalMessage(transaction, reference.id, text(data.ownerId));
    transaction.create(reference.collection("messages").doc(), {visibility: "customer", senderType: data.ownerType === "public" ? "public" : "account", senderId: data.ownerId || null, senderName: data.ownerName, message: data.message, createdAt: FieldValue.serverTimestamp()});
    return next;
  });
  return {requestId: reference.id, number};
}

async function account(uid: string): Promise<{ownerType: "store" | "driver" | "customer"; ownerName: string; ownerEmail: string}> {
  const user = await db.collection("users").doc(uid).get();
  const data = user.data() ?? {};
  const accountType = text(data.accountType);
  if (data.isActive === false) throw new HttpsError("permission-denied", "This account cannot submit support requests.");
  if (accountType === "driver") {
    const driver = await db.collection("drivers").doc(uid).get();
    const driverData = driver.data() ?? {};
    return {ownerType: "driver", ownerName: [text(driverData.firstName), text(driverData.lastName)].filter(Boolean).join(" ") || text(data.displayName) || "Driver", ownerEmail: text(data.email)};
  }
  if (accountType === "store_owner") {
    const stores = await db.collection("stores").where("ownerId", "==", uid).limit(1).get();
    return {ownerType: "store", ownerName: text(stores.docs[0]?.data().name) || text(data.displayName) || "Store owner", ownerEmail: text(data.email)};
  }
  /* The customer app asks here too, for questions that aren't about one order. */
  if (accountType === "customer") return {ownerType: "customer", ownerName: text(data.displayName) || [text(data.firstName), text(data.lastName)].filter(Boolean).join(" ") || "Customer", ownerEmail: text(data.email)};
  throw new HttpsError("permission-denied", "This account cannot contact LIA Support here.");
}

export const createAccountSupportRequest = onCall({region: "us-central1"}, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to contact LIA Support.");
  await enforceCallableAbuseProtection({operation: "account-support-create", uid: request.auth.uid, appCheckVerified: Boolean(request.app), maximumRequests: 5, windowSeconds: 3600});
  const input = record(request.data); const reason = text(input.reason); const message = text(input.message);
  if (!reasons.has(reason)) throw new HttpsError("invalid-argument", "Choose a valid support reason.");
  if (message.length < 10 || message.length > 2_000) throw new HttpsError("invalid-argument", "Describe the issue using 10 to 2,000 characters.");
  const owner = await account(request.auth.uid);
  /* The app from before people could choose sends no channel. */
  const channel = supportChannel({channel: input.channel, ownerType: owner.ownerType});
  if (channel === "email" && !owner.ownerEmail) throw new HttpsError("failed-precondition", "Your account has no email address. Choose chat.");
  return {success: true, ...await createRequestWithInitialMessage({...owner, ownerId: request.auth.uid, channel, reason, message})};
});

export const createPublicSupportRequest = onCall({region: "us-central1"}, async (request) => {
  const input = record(request.data);
  const name = text(input.name);
  const email = text(input.email).toLowerCase();
  const reason = text(input.reason);
  const message = text(input.message);
  if (text(input.website)) return {success: true}; // Honeypot: silently discard automated form submissions.
  if (name.length < 2 || name.length > 100) throw new HttpsError("invalid-argument", "Enter your name using 2 to 100 characters.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw new HttpsError("invalid-argument", "Enter a valid email address.");
  if (!reasons.has(reason)) throw new HttpsError("invalid-argument", "Choose a valid question type.");
  if (message.length < 10 || message.length > 2_000) throw new HttpsError("invalid-argument", "Write your question using 10 to 2,000 characters.");
  await enforceCallableAbuseProtection({operation: "public-support-create", uid: email, appCheckVerified: Boolean(request.app), maximumRequests: 3, windowSeconds: 3600});
  return {success: true, ...await createRequestWithInitialMessage({ownerId: "", ownerType: "public", ownerName: name, ownerEmail: email, channel: "email", reason, message, source: "public_website"})};
});

/* The owner's side never shows private notes, or which administrator answered. */
function ownerConversation(id: string, data: Data) {
  const last = record(data.lastMessage);
  return {
    id, number: supportNumber(data), channel: supportChannel(data), reason: text(data.reason), closed: text(data.status) === "resolved", createdAt: timestamp(data.createdAt), updatedAt: timestamp(data.updatedAt),
    lastMessage: {fromLia: last.from === "lia", text: text(last.text) || text(data.message).slice(0, 200)},
  };
}

async function ownConversation(uid: string, requestId: string) {
  const reference = db.collection("accountSupportRequests").doc(requestId);
  const snapshot = await reference.get();
  /* The same answer for someone else's conversation as for one that doesn't exist. */
  if (!snapshot.exists || text(snapshot.data()?.ownerId) !== uid) throw new HttpsError("not-found", "This conversation was not found.");
  const data: Data = {...snapshot.data(), number: (await supportNumbers(db, [snapshot])).get(requestId)};
  return {reference, data};
}

/** The newest messages, oldest first. */
async function newestMessages(reference: FirebaseFirestore.DocumentReference) {
  const messages = await reference.collection("messages").orderBy("createdAt", "desc").limit(MESSAGES_SHOWN).get();
  return messages.docs.reverse();
}

/* "open" and "history" are what LIA didn't finish and what it did. Without a view it is all of them. */
const OWN_VIEWS = new Map([["open", ["open", "in_review", "responded"]], ["history", ["resolved"]]]);

export const getAccountSupportConversations = onCall({region: "us-central1"}, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to see your messages.");
  const input = record(request.data);
  const all = db.collection("accountSupportRequests");
  const own = all.where("ownerId", "==", request.auth.uid);
  const statuses = OWN_VIEWS.get(text(input.view));
  const {documents, nextCursor} = await listRows(
    (statuses ? own.where("status", "in", statuses) : own).orderBy("createdAt", "desc"),
    await cursorDocument(all, input.cursor),
  );
  const numbers = await supportNumbers(db, documents);
  return {conversations: documents.map((document) => ownerConversation(document.id, {...document.data(), number: numbers.get(document.id)})), nextCursor};
});

export const getAccountSupportConversation = onCall({region: "us-central1"}, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to see your messages.");
  const requestId = conversationId(record(request.data).requestId);
  const {reference, data} = await ownConversation(request.auth.uid, requestId);
  const documents = (await newestMessages(reference)).filter((document) => document.get("visibility") === "customer");
  const messages = documents.map((document) => ({id: document.id, fromLia: document.get("senderType") === "admin", message: text(document.get("message")), createdAt: timestamp(document.get("createdAt"))}));
  if (messages.length === 0 && text(data.message)) messages.push({id: "initial-legacy-message", fromLia: false, message: text(data.message), createdAt: timestamp(data.createdAt)});
  /* LIA sees "Seen" under its last message. */
  if (messages.at(-1)?.fromLia && supportChannel(data) === "chat") await db.collection("supportSignals").doc(requestId).set({ownerId: request.auth.uid, ownerSeenAt: FieldValue.serverTimestamp()}, {merge: true});
  return {conversation: ownerConversation(requestId, data), messages};
});

export const sendAccountSupportMessage = onCall({region: "us-central1"}, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to write to LIA Support.");
  const uid = request.auth.uid;
  const input = record(request.data); const requestId = conversationId(input.requestId); const message = text(input.message);
  if (!message || message.length > 2_000) throw new HttpsError("invalid-argument", "Write a message of up to 2,000 characters.");
  await enforceCallableAbuseProtection({operation: "account-support-message", uid, appCheckVerified: Boolean(request.app), maximumRequests: 60, windowSeconds: 3600});
  const {reference, data} = await ownConversation(uid, requestId);
  if (supportChannel(data) !== "chat") throw new HttpsError("failed-precondition", "LIA answers this question by email. Reply to that email to add something.");
  const owner = await account(uid);
  const messageReference = reference.collection("messages").doc();
  const startsWaiting = await db.runTransaction(async (transaction) => {
    const current = (await transaction.get(reference)).data() ?? {};
    if (text(current.status) === "resolved") throw new HttpsError("failed-precondition", FINISHED);
    const waits = WAITING_SUPPORT.includes(text(current.status));
    /* While it waits already, "updatedAt" keeps the time of the first message without an answer. */
    transaction.update(reference, {
      lastMessage: lastMessage("owner", message),
      ...(waits ? {} : {status: text(record(current.assignedTo).uid) ? "in_review" : "open", updatedAt: FieldValue.serverTimestamp()}),
    });
    transaction.create(messageReference, {visibility: "customer", senderType: "account", senderId: uid, senderName: owner.ownerName, message, createdAt: FieldValue.serverTimestamp()});
    signalMessage(transaction, requestId, uid);
    return !waits;
  });
  /* Administrators hear about the first message after their answer, not about every line. */
  if (startsWaiting) {
    /* The message is saved, so it must not look failed. A chat never sends emails. */
    try {
      await notifyActiveAdministrators({
        title: `${owner.ownerName} wrote back in chat #${data.number}`, body: message.slice(0, 300), type: "account",
        deepLink: `/admin/requests/support/${encodeURIComponent(requestId)}`, subject: {type: "account-support", id: requestId}, dedupeKey: `account-support-${requestId}-${messageReference.id}`,
      });
    } catch (error) { console.error("Administrators were not told about a support message.", {requestId, error}); }
  }
  return {success: true, messageId: messageReference.id};
});

/** The full answer, for who chose email. */
async function emailReply(requestId: string, messageId: string, data: Data, message: string): Promise<boolean> {
  const ownerType = text(data.ownerType);
  try {
    return await enqueueEmail({
      dedupeKey: `support-response:${requestId}:${messageId}`, to: text(data.ownerEmail),
      category: ownerType === "driver" ? "driver_support" : ownerType === "store" ? "store_support" : "public_support",
      ...supportReplyEmail({name: text(data.ownerName), reply: message, question: text(data.message), number: supportNumber(data)}),
      tags: {support_request_id: requestId},
    });
  } catch (error) {
    /* The reply is already saved, so report the missing email instead of failing the whole reply. */
    console.error("Support response email could not be queued.", {requestId, error});
    return false;
  }
}

export const respondAdminAccountSupportRequest = onCall({region: "us-central1"}, async (request) => {
  const administrator = await requireAdminPermission(request, "support", "write");
  const input = record(request.data); const requestId = conversationId(input.requestId); const message = text(input.message); const status = text(input.status) || "responded";
  if (!message || message.length > 2_000) throw new HttpsError("invalid-argument", "Write an answer of up to 2,000 characters.");
  if (!["in_review", "responded"].includes(status)) throw new HttpsError("invalid-argument", "Choose a valid support status.");
  const reference = db.collection("accountSupportRequests").doc(requestId); const snapshot = await reference.get();
  if (!snapshot.exists) throw new HttpsError("not-found", "The support request was not found.");
  const data = snapshot.data() ?? {}; const ownerId = text(data.ownerId); const ownerType = text(data.ownerType);
  if (text(data.status) === "resolved") throw new HttpsError("failed-precondition", "This conversation is done. Open it again first.");
  const byEmail = supportChannel(data) === "email";
  const messageReference = reference.collection("messages").doc(); const batch = db.batch();
  batch.update(reference, {
    status, lastMessage: lastMessage("lia", message), adminResponse: {message, respondedAt: FieldValue.serverTimestamp(), responderId: administrator.uid},
    updatedAt: FieldValue.serverTimestamp(),
  });
  batch.create(messageReference, {visibility: "customer", senderType: "admin", senderId: administrator.uid, senderName: administrator.displayName || administrator.email, message, createdAt: FieldValue.serverTimestamp()});
  if (!byEmail) signalMessage(batch, requestId, ownerId);
  await batch.commit();
  if (ownerId) {
    const page = supportPage(ownerType, requestId);
    /* Saved already, so nothing after this may make it look failed: someone would send it twice. */
    try {
      await db.collection("users").doc(ownerId).collection("notifications").doc(`account-support-${requestId}`).set({title: "LIA Support replied", body: message.slice(0, 300), type: "system", ...(page ? {deepLink: page} : {}), read: false, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()}, {merge: true});
      await notificationService.sendToUser(ownerId, "LIA Support replied", message.slice(0, 300), page ?? undefined);
    } catch (error) { console.error("Support response notification failed.", {requestId, error}); }
  }
  /* False only when an email was needed and could not be sent. */
  const emailed = byEmail ? await emailReply(requestId, messageReference.id, data, message) : true;
  await writeAdminAuditLog(administrator, {action: "account_support_replied", targetType: "account_support_request", targetId: requestId, reason: message, details: {status, ownerId, emailed}});
  return {success: true, emailed, messageId: messageReference.id};
});

/** Ends a conversation, which moves it to the support history, or opens it again. Only an administrator opens it again. */
export const setAdminAccountSupportStatus = onCall({region: "us-central1"}, async (request) => {
  const administrator = await requireAdminPermission(request, "support", "write");
  const input = record(request.data); const requestId = conversationId(input.requestId); const done = input.done === true;
  const reference = db.collection("accountSupportRequests").doc(requestId);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists) throw new HttpsError("not-found", "The support request was not found.");
    const assigned = text(record(snapshot.get("assignedTo")).uid);
    transaction.update(reference, {status: done ? "resolved" : assigned ? "in_review" : "open", updatedAt: FieldValue.serverTimestamp()});
    if (supportChannel(snapshot.data() ?? {}) === "chat") signalChange(transaction, requestId, text(snapshot.get("ownerId")));
  });
  await writeAdminAuditLog(administrator, {action: done ? "support_request_closed" : "support_request_reopened", targetType: "account_support_request", targetId: requestId});
  return {success: true};
});

export const getAdminAccountSupportConversation = onCall({region: "us-central1"}, async (request) => {
  await requireAdminPermission(request, "support"); const requestId = text(record(request.data).requestId);
  if (!requestId || requestId.includes("/")) throw new HttpsError("invalid-argument", "Support request is required.");
  const reference = db.collection("accountSupportRequests").doc(requestId); const [snapshot, messages] = await Promise.all([reference.get(), newestMessages(reference)]);
  if (!snapshot.exists) throw new HttpsError("not-found", "The support request was not found.");
  const requestData: Data = {...snapshot.data(), number: (await supportNumbers(db, [snapshot])).get(requestId)};
  const conversation = messages.map((document) => ({id: document.id, visibility: text(document.data().visibility), senderType: text(document.data().senderType), senderName: text(document.data().senderName), message: text(document.data().message), createdAt: timestamp(document.data().createdAt)}));
  if (conversation.length === 0 && text(requestData.message)) conversation.push({id: "initial-legacy-message", visibility: "customer", senderType: text(requestData.ownerType), senderName: text(requestData.ownerName), message: text(requestData.message), createdAt: timestamp(requestData.createdAt)});
  return {request: mapRequest(snapshot.id, requestData), messages: conversation};
});

export const assignAdminAccountSupportRequest = onCall({region: "us-central1"}, async (request) => {
  const administrator = await requireAdminPermission(request, "support", "write"); const input = record(request.data); const requestId = text(input.requestId); const assigneeId = text(input.assigneeId);
  if (!requestId || requestId.includes("/")) throw new HttpsError("invalid-argument", "Support request is required.");
  let assignedTo: Data | null = null;
  if (assigneeId) { const assignee = await db.collection("admins").doc(assigneeId).get(); if (!assignee.exists || assignee.data()?.isActive !== true) throw new HttpsError("failed-precondition", "Choose an active administrator."); assignedTo = {uid: assignee.id, name: text(assignee.data()?.displayName), email: text(assignee.data()?.email)}; }
  const reference = db.collection("accountSupportRequests").doc(requestId);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists) throw new HttpsError("not-found", "The support request was not found.");
    /* An answered conversation stays answered, and how long someone waits doesn't start again. */
    transaction.update(reference, {assignedTo, ...(WAITING_SUPPORT.includes(text(snapshot.get("status"))) ? {status: assignedTo ? "in_review" : "open"} : {})});
  });
  await writeAdminAuditLog(administrator, {action: assignedTo ? "support_request_assigned" : "support_request_unassigned", targetType: "account_support_request", targetId: requestId, details: {assigneeId: assigneeId || null}}); return {success: true};
});

export const getAdminSupportAssignees = onCall({region: "us-central1"}, async (request) => {
  await requireAdminPermission(request, "support"); const snapshot = await db.collection("admins").where("isActive", "==", true).limit(100).get();
  return {assignees: snapshot.docs.flatMap((document) => { const data = document.data(); const permissions = record(data.permissions); if (data.role !== "master_admin" && !["read", "write"].includes(text(permissions.support))) return []; return [{uid: document.id, name: text(data.displayName), email: text(data.email)}]; })};
});

export const addAdminAccountSupportInternalNote = onCall({region: "us-central1"}, async (request) => {
  const administrator = await requireAdminPermission(request, "support", "write"); const input = record(request.data); const requestId = text(input.requestId); const message = text(input.message);
  if (!requestId || requestId.includes("/") || message.length < 2 || message.length > 2000) throw new HttpsError("invalid-argument", "Enter a valid internal note.");
  const reference = db.collection("accountSupportRequests").doc(requestId); if (!(await reference.get()).exists) throw new HttpsError("not-found", "The support request was not found.");
  await reference.collection("messages").add({visibility: "internal", senderType: "admin", senderId: administrator.uid, senderName: administrator.displayName || administrator.email, message, createdAt: FieldValue.serverTimestamp()});
  await writeAdminAuditLog(administrator, {action: "support_internal_note_added", targetType: "account_support_request", targetId: requestId}); return {success: true};
});
