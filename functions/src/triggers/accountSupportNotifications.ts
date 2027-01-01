import {onDocumentCreated} from "firebase-functions/v2/firestore";
import {notifyActiveAdministrators} from "../admin/adminNotificationService";
import {supportChannel, supportNumber} from "../common/supportRequests";
import {queueAdminActionEmail} from "../email/emailEventService";

type Data = Record<string, unknown>;
const text = (value: unknown): string => typeof value === "string" ? value.trim() : "";

export const accountSupportRequestCreated = onDocumentCreated({document: "accountSupportRequests/{requestId}", region: "us-central1", database: "default"}, async (event) => {
  const data = (event.data?.data() ?? {}) as Data; const requestId = event.params.requestId;
  const ownerType = text(data.ownerType) || "account"; const ownerName = text(data.ownerName) || "A user"; const reason = text(data.reason).replace(/_/g, " ") || "support";
  const number = supportNumber(data); const byEmail = supportChannel(data) === "email";
  const title = `New ${byEmail ? "question" : "chat"}${number === null ? "" : ` #${number}`} from a ${ownerType === "public" ? "website visitor" : ownerType}`;
  const summary = `${ownerName} needs help with ${reason}.`; const path = `/admin/requests/support/${encodeURIComponent(requestId)}`;
  await Promise.all([
    notifyActiveAdministrators({title, body: summary, type: "account", deepLink: path, subject: {type: "account-support", id: requestId}, dedupeKey: `account-support-${requestId}`}),
    /* A chat never sends emails, to LIA neither. */
    ...(byEmail ? [queueAdminActionEmail({dedupeKey: `admin-account-support:${requestId}`, category: "admin_support", title, summary, path})] : []),
  ]);
});
