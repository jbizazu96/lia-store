import * as admin from "firebase-admin";
import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {requireAdminPermission} from "../admin/adminAuthorizationService";
import {writeAdminAuditLog} from "../admin/adminAuditLogService";
import {cursorDocument, listRows} from "../admin/adminLists";
import {enforceCallableAbuseProtection} from "../security/callableAbuseProtection";
import {notifyActiveAdministrators} from "../admin/adminNotificationService";
import {queueAdminActionEmail} from "../email/emailEventService";
import {notificationService} from "../services/notificationService";
import {enqueueEmail} from "../email/emailQueueService";
import {driverAccountActivityEmail, supportReplyEmail} from "../email/emailTemplates";

if (admin.apps.length === 0) admin.initializeApp();
const db = getFirestore("default");
const reasons = new Set(["account", "orders", "payments", "delivery", "technical", "other"]);
/** A conversation waits for LIA in these, and "updatedAt" is since when. */
export const WAITING_SUPPORT = ["open", "in_review"];
/* Several answers in a row send one email; the others are in the chat and the notifications. */
const EMAIL_AGAIN_MS = 15 * 60_000;
const MESSAGES_SHOWN = 200;
type Data = Record<string, unknown>;
const record = (value: unknown): Data => value && typeof value === "object" && !Array.isArray(value) ? value as Data : {};
const text = (value: unknown): string => typeof value === "string" ? value.trim() : "";
const timestamp = (value: unknown): string | null => value && typeof value === "object" && "toDate" in value && typeof value.toDate === "function" ? value.toDate().toISOString() : null;

/** Stores and drivers chat on their own site. Everyone else gets the answers by email. */
const canChat = (ownerType: string): boolean => ownerType === "store" || ownerType === "driver";
const supportPage = (ownerType: string): string => ownerType === "driver" ? "/driver/settings/help" : "/store/settings?section=support";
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

function mapRequest(id: string, data: Data) {
  const response = record(data.adminResponse);
  const assigned = record(data.assignedTo);
  return {id, ownerId: text(data.ownerId), ownerType: text(data.ownerType), ownerName: text(data.ownerName), ownerEmail: text(data.ownerEmail), reason: text(data.reason), message: text(data.message), status: text(data.status) || "open", createdAt: timestamp(data.createdAt), updatedAt: timestamp(data.updatedAt), assignedTo: text(assigned.uid) ? {uid: text(assigned.uid), name: text(assigned.name), email: text(assigned.email)} : null, adminResponse: text(response.message) ? {message: text(response.message), respondedAt: timestamp(response.respondedAt)} : null};
}

async function createRequestWithInitialMessage(reference: FirebaseFirestore.DocumentReference, data: Data): Promise<void> {
  const messageReference = reference.collection("messages").doc(); const batch = db.batch();
  batch.create(reference, {...data, lastMessage: lastMessage("owner", text(data.message))});
  if (canChat(text(data.ownerType))) signalMessage(batch, reference.id, text(data.ownerId));
  batch.create(messageReference, {visibility: "customer", senderType: data.ownerType === "public" ? "public" : "account", senderId: data.ownerId || null, senderName: data.ownerName, message: data.message, createdAt: FieldValue.serverTimestamp()});
  await batch.commit();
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
  const reference = db.collection("accountSupportRequests").doc();
  await createRequestWithInitialMessage(reference, {...owner, ownerId: request.auth.uid, reason, message, status: "open", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()});
  return {success: true, requestId: reference.id};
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
  const reference = db.collection("accountSupportRequests").doc();
  await createRequestWithInitialMessage(reference, {ownerId: "", ownerType: "public", ownerName: name, ownerEmail: email, reason, message, source: "public_website", status: "open", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()});
  return {success: true, requestId: reference.id};
});

/* The owner's side never shows private notes, or which administrator answered. */
function ownerConversation(id: string, data: Data) {
  const last = record(data.lastMessage);
  return {
    id, reason: text(data.reason), closed: text(data.status) === "resolved", createdAt: timestamp(data.createdAt), updatedAt: timestamp(data.updatedAt),
    lastMessage: {fromLia: last.from === "lia", text: text(last.text) || text(data.message).slice(0, 200)},
  };
}

async function ownConversation(uid: string, requestId: string) {
  const reference = db.collection("accountSupportRequests").doc(requestId);
  const snapshot = await reference.get();
  /* The same answer for someone else's conversation as for one that doesn't exist. */
  if (!snapshot.exists || text(snapshot.data()?.ownerId) !== uid) throw new HttpsError("not-found", "This conversation was not found.");
  return {reference, data: snapshot.data() ?? {}};
}

/** The newest messages, oldest first. */
async function newestMessages(reference: FirebaseFirestore.DocumentReference) {
  const messages = await reference.collection("messages").orderBy("createdAt", "desc").limit(MESSAGES_SHOWN).get();
  return messages.docs.reverse();
}

export const getAccountSupportConversations = onCall({region: "us-central1"}, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to see your messages.");
  const all = db.collection("accountSupportRequests");
  const {documents, nextCursor} = await listRows(
    all.where("ownerId", "==", request.auth.uid).orderBy("createdAt", "desc"),
    await cursorDocument(all, record(request.data).cursor),
  );
  return {conversations: documents.map((document) => ownerConversation(document.id, document.data())), nextCursor};
});

export const getAccountSupportConversation = onCall({region: "us-central1"}, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to see your messages.");
  const requestId = conversationId(record(request.data).requestId);
  const {reference, data} = await ownConversation(request.auth.uid, requestId);
  const documents = (await newestMessages(reference)).filter((document) => document.get("visibility") === "customer");
  const messages = documents.map((document) => ({id: document.id, fromLia: document.get("senderType") === "admin", message: text(document.get("message")), createdAt: timestamp(document.get("createdAt"))}));
  if (messages.length === 0 && text(data.message)) messages.push({id: "initial-legacy-message", fromLia: false, message: text(data.message), createdAt: timestamp(data.createdAt)});
  /* LIA sees "Seen" under its last message. */
  if (messages.at(-1)?.fromLia) await db.collection("supportSignals").doc(requestId).set({ownerId: request.auth.uid, ownerSeenAt: FieldValue.serverTimestamp()}, {merge: true});
  return {conversation: ownerConversation(requestId, data), messages};
});

export const sendAccountSupportMessage = onCall({region: "us-central1"}, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to write to LIA Support.");
  const uid = request.auth.uid;
  const input = record(request.data); const requestId = conversationId(input.requestId); const message = text(input.message);
  if (!message || message.length > 2_000) throw new HttpsError("invalid-argument", "Write a message of up to 2,000 characters.");
  await enforceCallableAbuseProtection({operation: "account-support-message", uid, appCheckVerified: Boolean(request.app), maximumRequests: 60, windowSeconds: 3600});
  const {reference} = await ownConversation(uid, requestId);
  const owner = await account(uid);
  if (!canChat(owner.ownerType)) throw new HttpsError("permission-denied", "This account gets its answers by email.");
  const messageReference = reference.collection("messages").doc();
  const startsWaiting = await db.runTransaction(async (transaction) => {
    const current = (await transaction.get(reference)).data() ?? {};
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
    const title = `${owner.ownerName} wrote back`;
    const path = `/admin/requests/support/${encodeURIComponent(requestId)}`;
    const dedupeKey = `account-support-${requestId}-${messageReference.id}`;
    const told = await Promise.allSettled([
      notifyActiveAdministrators({title, body: message.slice(0, 300), type: "account", deepLink: path, subject: {type: "account-support", id: requestId}, dedupeKey}),
      queueAdminActionEmail({dedupeKey: `admin-${dedupeKey}`, category: "admin_support", title, summary: message, path}),
    ]);
    /* The message is saved, so it must not look failed. */
    told.forEach((result) => { if (result.status === "rejected") console.error("Administrators were not told about a support message.", {requestId, error: result.reason}); });
  }
  return {success: true, messageId: messageReference.id};
});

export const getAdminAccountSupportRequests = onCall({region: "us-central1"}, async (request) => {
  await requireAdminPermission(request, "support");
  const input = record(request.data); const requestedStatus = text(input.status) || "all";
  const all = db.collection("accountSupportRequests");
  const {documents, nextCursor} = await listRows(
    (requestedStatus === "all" ? all : all.where("status", "==", requestedStatus)).orderBy("createdAt", "desc"),
    await cursorDocument(all, input.cursor),
  );
  return {requests: documents.map((document) => mapRequest(document.id, document.data())), nextCursor};
});

/* Website visitors have no LIA account, and notifications shorten the reply, so everyone also gets it in full by email. */
async function emailReply(requestId: string, messageId: string, data: Data, message: string): Promise<boolean> {
  const ownerType = text(data.ownerType); const ownerId = text(data.ownerId);
  const delivery = {dedupeKey: `support-response:${requestId}:${messageId}`, to: text(data.ownerEmail)};
  try {
    if (ownerType === "driver") {
      const template = driverAccountActivityEmail({driverName: text(data.ownerName) || "Driver", title: "LIA Support replied", summary: message, badge: "LIA SUPPORT", actionLabel: "Answer LIA", url: `https://www.liamarketplace.com${supportPage(ownerType)}`});
      return await enqueueEmail({...delivery, category: "driver_support", ...template, tags: {driver_id: ownerId, support_request_id: requestId}});
    }
    const byEmail = !canChat(ownerType);
    const template = supportReplyEmail({name: text(data.ownerName), reply: message, question: text(data.message), ...(byEmail ? {} : {action: {label: "Answer LIA", url: `https://www.liamarketplace.com${supportPage(ownerType)}`}})});
    return await enqueueEmail({...delivery, category: byEmail ? "public_support" : "store_support", ...template, tags: {support_request_id: requestId}});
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
  if (!["in_review", "responded", "resolved"].includes(status)) throw new HttpsError("invalid-argument", "Choose a valid support status.");
  const reference = db.collection("accountSupportRequests").doc(requestId); const snapshot = await reference.get();
  if (!snapshot.exists) throw new HttpsError("not-found", "The support request was not found.");
  const data = snapshot.data() ?? {}; const ownerId = text(data.ownerId); const ownerType = text(data.ownerType);
  const emailedAt = data.emailedAt instanceof Timestamp ? data.emailedAt.toMillis() : 0;
  const needsEmail = !canChat(ownerType) || Date.now() - emailedAt > EMAIL_AGAIN_MS;
  const messageReference = reference.collection("messages").doc(); const batch = db.batch();
  batch.update(reference, {
    status, lastMessage: lastMessage("lia", message), adminResponse: {message, respondedAt: FieldValue.serverTimestamp(), responderId: administrator.uid},
    updatedAt: FieldValue.serverTimestamp(), ...(needsEmail ? {emailedAt: FieldValue.serverTimestamp()} : {}),
  });
  batch.create(messageReference, {visibility: "customer", senderType: "admin", senderId: administrator.uid, senderName: administrator.displayName || administrator.email, message, createdAt: FieldValue.serverTimestamp()});
  if (canChat(ownerType)) signalMessage(batch, requestId, ownerId);
  await batch.commit();
  if (ownerId) {
    const page = canChat(ownerType) ? supportPage(ownerType) : null;
    /* Saved already, so nothing after this may make it look failed: someone would send it twice. */
    try {
      await db.collection("users").doc(ownerId).collection("notifications").doc(`account-support-${requestId}`).set({title: "LIA Support replied", body: message.slice(0, 300), type: "system", ...(page ? {deepLink: page} : {}), read: false, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()}, {merge: true});
      await notificationService.sendToUser(ownerId, "LIA Support replied", message.slice(0, 300), page ?? undefined);
    } catch (error) { console.error("Support response notification failed.", {requestId, error}); }
  }
  /* False only when an email was needed and could not be sent. */
  const emailed = needsEmail ? await emailReply(requestId, messageReference.id, data, message) : true;
  await writeAdminAuditLog(administrator, {action: "account_support_replied", targetType: "account_support_request", targetId: requestId, reason: message, details: {status, ownerId, emailed}});
  return {success: true, emailed, messageId: messageReference.id};
});

/** Ends a conversation without a message, or opens it again. When they write again, it opens by itself. */
export const setAdminAccountSupportStatus = onCall({region: "us-central1"}, async (request) => {
  const administrator = await requireAdminPermission(request, "support", "write");
  const input = record(request.data); const requestId = conversationId(input.requestId); const done = input.done === true;
  const reference = db.collection("accountSupportRequests").doc(requestId);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists) throw new HttpsError("not-found", "The support request was not found.");
    const assigned = text(record(snapshot.get("assignedTo")).uid);
    transaction.update(reference, {status: done ? "resolved" : assigned ? "in_review" : "open", updatedAt: FieldValue.serverTimestamp()});
  });
  await writeAdminAuditLog(administrator, {action: done ? "support_request_closed" : "support_request_reopened", targetType: "account_support_request", targetId: requestId});
  return {success: true};
});

export const getAdminAccountSupportConversation = onCall({region: "us-central1"}, async (request) => {
  await requireAdminPermission(request, "support"); const requestId = text(record(request.data).requestId);
  if (!requestId || requestId.includes("/")) throw new HttpsError("invalid-argument", "Support request is required.");
  const reference = db.collection("accountSupportRequests").doc(requestId); const [snapshot, messages] = await Promise.all([reference.get(), newestMessages(reference)]);
  if (!snapshot.exists) throw new HttpsError("not-found", "The support request was not found.");
  const requestData = snapshot.data() ?? {};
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
