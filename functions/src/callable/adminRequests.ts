import * as admin from "firebase-admin";
import {Timestamp, getFirestore, type DocumentData, type Query, type QueryDocumentSnapshot} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {isMasterAdmin, requireActiveAdmin, type AdminPermission} from "../admin/adminAuthorizationService";
import {ADMIN_PAGE_SIZE} from "../admin/adminLists";
import {supportNumbers} from "../common/supportRequests";
import {WAITING_SUPPORT} from "./accountSupport";

if (admin.apps.length === 0) admin.initializeApp();
const db = getFirestore("default");
const text = (value: unknown): string => typeof value === "string" ? value.trim() : "";
const iso = (value: unknown): string | null => value instanceof Timestamp ? value.toDate().toISOString() : null;

type RequestType = "support" | "refund" | "deletion";
type Found = {type: RequestType; document: QueryDocumentSnapshot; at: Timestamp};

interface Source {
  permission: AdminPermission;
  collection: string;
  /** What LIA still has to answer, by how long it waits. */
  waiting: string[];
  waitingSince: string;
  /** Everything else, by when it was asked. */
  answered: string[];
  askedAt: string;
}

const SOURCES: Record<RequestType, Source> = {
  support: {permission: "support", collection: "accountSupportRequests", waiting: WAITING_SUPPORT, waitingSince: "updatedAt", answered: ["responded"], askedAt: "createdAt"},
  refund: {permission: "refunds", collection: "refundClaims", waiting: ["pending_review"], waitingSince: "createdAt", answered: ["approved", "rejected"], askedAt: "createdAt"},
  deletion: {permission: "deletion_requests", collection: "accountDeletionRequests", waiting: ["pending_review", "failed"], waitingSince: "requestedAt", answered: ["more_information_required", "approved", "scheduled", "processing", "completed", "rejected", "cancelled"], askedAt: "requestedAt"},
};
/* Support that LIA finished. */
const HISTORY = ["resolved"];
const TYPES = Object.keys(SOURCES) as RequestType[];

/* Where each kind continues, such as "support:1767200000.5,refund:1767100000.0". */
function readCursor(value: unknown): Partial<Record<RequestType, Timestamp>> {
  const cursor = text(value);
  if (!cursor) return {};
  return Object.fromEntries(cursor.split(",").map((part) => {
    const match = /^(support|refund|deletion):(\d{1,12})\.(\d{1,9})$/.exec(part);
    if (!match) throw new HttpsError("invalid-argument", "The page is invalid.");
    return [match[1], new Timestamp(Number(match[2]), Number(match[3]))];
  }));
}
const writeCursor = (after: Partial<Record<RequestType, Timestamp>>) =>
  Object.entries(after).map(([type, at]) => `${type}:${at.seconds}.${at.nanoseconds}`).join(",");

/** The names behind the accounts someone asked to delete. */
async function ownerNames(requests: DocumentData[]): Promise<Map<string, string>> {
  const ids = (type: string) => [...new Set(requests.filter(({ownerType}) => ownerType === type).map(({ownerId}) => text(ownerId)).filter(Boolean))];
  const [customers, drivers, stores] = [ids("customer"), ids("driver"), ids("store")];
  const [people, storeDocuments] = await Promise.all([
    customers.length + drivers.length ? db.getAll(...customers.map((id) => db.doc(`users/${id}`)), ...drivers.map((id) => db.doc(`drivers/${id}`))) : [],
    stores.length ? db.collection("stores").where("ownerId", "in", stores).get().then(({docs}) => docs) : [],
  ]);
  return new Map([
    ...people.map((person) => [person.id, text(person.get("displayName")) || [text(person.get("firstName")), text(person.get("lastName"))].filter(Boolean).join(" ")] as const),
    ...storeDocuments.map((store) => [text(store.get("ownerId")), text(store.get("name"))] as const),
  ]);
}

async function rows(found: Found[]) {
  const of = (type: RequestType) => found.filter((item) => item.type === type).map(({document}) => document);
  const claims = of("refund");
  const [orders, names, numbers] = await Promise.all([
    claims.length ? db.getAll(...claims.map((claim) => db.doc(`orders/${text(claim.get("orderId")) || "none"}`))) : [],
    ownerNames(of("deletion").map((document) => document.data())),
    supportNumbers(db, of("support")),
  ]);
  const orderOf = new Map(claims.map((claim, index) => [claim.id, orders[index]]));

  return found.map(({type, document, at}) => {
    const row = {type, id: document.id, status: text(document.get("status")) || "open", date: iso(at), reason: "", ownerType: "customer", name: "", message: "", orderNumber: "", handledBy: "", number: null as number | null};
    if (type === "refund") {
      const order = orderOf.get(document.id);
      return {...row, reason: text(document.get("reason")), message: text(document.get("description")).slice(0, 200), name: text(order?.get("customer.name")) || "Customer", orderNumber: text(order?.get("orderNumber"))};
    }
    const ownerType = text(document.get("ownerType")) || "customer";
    if (type === "deletion") return {...row, ownerType, reason: text(document.get("reasonCode")) || "other", name: names.get(text(document.get("ownerId"))) ?? ""};
    return {
      ...row, number: numbers.get(document.id) ?? null, ownerType, reason: text(document.get("reason")), name: text(document.get("ownerName")),
      message: text(document.get("lastMessage.text")) || text(document.get("message")).slice(0, 200),
      handledBy: text(document.get("assignedTo.name")) || text(document.get("assignedTo.email")),
    };
  });
}

/**
 * Support, refund claims and account deletions in one list, each only for who
 * may open it. What waits is sorted by the longest wait, the rest by the newest.
 * "history" is finished support, and `number` finds one conversation.
 */
export const getAdminRequests = onCall({region: "us-central1"}, async (request) => {
  const administrator = await requireActiveAdmin(request);
  const input = (request.data ?? {}) as Record<string, unknown>;
  const allowed = TYPES.filter((type) => isMasterAdmin(administrator) || administrator.permissions[SOURCES[type].permission]);
  const history = input.view === "history" || input.number !== undefined;
  const wanted = history ? allowed.filter((type) => type === "support") : allowed.filter((type) => !text(input.type) || type === input.type);
  if (wanted.length === 0) throw new HttpsError("permission-denied", "You do not have permission to access this admin area.");

  if (input.number !== undefined) {
    const number = Number(input.number);
    if (!Number.isSafeInteger(number) || number < 1) throw new HttpsError("invalid-argument", "Enter a support number, such as 1001.");
    const {docs} = await db.collection(SOURCES.support.collection).where("number", "==", number).limit(1).get();
    return {requests: await rows(docs.map((document) => ({type: "support", document, at: document.get("createdAt") as Timestamp}))), nextCursor: null};
  }

  const waiting = !history && input.view !== "answered";
  const after = readCursor(input.cursor);
  const pages = await Promise.all(wanted.map(async (type) => {
    const source = SOURCES[type];
    const field = waiting ? source.waitingSince : source.askedAt;
    const statuses = history ? HISTORY : waiting ? source.waiting : source.answered;
    const all: Query = db.collection(source.collection);
    /* One person's history, beside their chat. */
    const query = (history && text(input.ownerId) ? all.where("ownerId", "==", text(input.ownerId)) : all).where("status", "in", statuses).orderBy(field, waiting ? "asc" : "desc");
    const from = after[type];
    /* One extra row tells whether there is a next page. */
    const {docs} = await (from ? query.startAfter(from) : query).limit(ADMIN_PAGE_SIZE + 1).get();
    return docs.flatMap((document): Found[] => {
      const at: unknown = document.get(field);
      return at instanceof Timestamp ? [{type, document, at}] : [];
    });
  }));
  const sorted = pages.flat().sort((one, other) => (one.at.toMillis() - other.at.toMillis()) * (waiting ? 1 : -1));
  const shown = sorted.slice(0, ADMIN_PAGE_SIZE);
  shown.forEach(({type, at}) => { after[type] = at; });
  return {requests: await rows(shown), nextCursor: sorted.length > shown.length ? writeCursor(after) : null};
});
