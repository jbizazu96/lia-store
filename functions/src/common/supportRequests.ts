import {FieldValue, type DocumentData, type DocumentSnapshot, type Firestore, type Transaction} from "firebase-admin/firestore";

/*
 * How LIA answers: in the chat, which never sends emails, or by email. People
 * choose it when they write. Before they could, stores and drivers had the chat.
 */
export type SupportChannel = "chat" | "email";
export const supportChannel = (data: DocumentData): SupportChannel =>
  data.channel === "chat" || data.channel === "email" ? data.channel : data.ownerType === "store" || data.ownerType === "driver" ? "chat" : "email";

/* The first support number; the next ones follow. It is a name, not a secret: every page still checks who asks. */
const FIRST_NUMBER = 1001;
const counter = (db: Firestore) => db.collection("supportCounters").doc("number");
export const supportNumber = (data: DocumentData): number | null => typeof data.number === "number" ? data.number : null;

/** The next free number. Call it before the transaction writes anything. */
export async function takeSupportNumbers(db: Firestore, transaction: Transaction, count: number): Promise<number> {
  const last: unknown = (await transaction.get(counter(db))).get("last");
  const first = typeof last === "number" ? last + 1 : FIRST_NUMBER;
  transaction.set(counter(db), {last: first + count - 1, updatedAt: FieldValue.serverTimestamp()});
  return first;
}

/** Each one's number. Requests from before there were numbers get one the first time someone looks. */
export async function supportNumbers(db: Firestore, documents: DocumentSnapshot[]): Promise<Map<string, number>> {
  const numbers = new Map(documents.flatMap((document) => {
    const number = supportNumber(document.data() ?? {});
    return number === null ? [] : [[document.id, number] as const];
  }));
  const without = documents.filter(({id}) => !numbers.has(id)).map(({ref}) => ref);
  if (without.length === 0) return numbers;
  const added = await db.runTransaction(async (transaction) => {
    /* Another page may have given them one a moment ago. */
    const fresh = (await transaction.getAll(...without)).filter((document) => document.exists);
    const missing = fresh.filter((document) => supportNumber(document.data() ?? {}) === null);
    const first = missing.length > 0 ? await takeSupportNumbers(db, transaction, missing.length) : 0;
    missing.forEach((document, index) => transaction.update(document.ref, {number: first + index}));
    return fresh.map((document) => [document.id, supportNumber(document.data() ?? {}) ?? first + missing.findIndex(({id}) => id === document.id)] as const);
  });
  added.forEach(([id, number]) => numbers.set(id, number));
  return numbers;
}
