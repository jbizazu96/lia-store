import {createRequire} from "node:module";
import {resolve} from "node:path";
import {beforeAll, describe, expect, it, vi} from "vitest";

/* These tests write data, so they must never reach a real project. */
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run this test with npm run test:rules, which starts the emulator.");

type Callable = {run: (request: unknown) => Promise<unknown>};
type Row = {type: string; id: string; name: string; message: string; orderNumber: string};
type Chat = {conversation: {closed: boolean; number: number; channel: string}; messages: Array<{message: string; fromLia: boolean}>};
const calls: Record<string, Callable> = {};
let db: import("firebase-admin/firestore").Firestore;
const ask = async <T>(uid: string, name: string, data: Record<string, unknown> = {}) =>
  await calls[name].run({auth: {uid, token: {email: `${uid}@example.com`, email_verified: true}}, data}) as T;
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);
const saved = async (id: string) => (await db.doc(`accountSupportRequests/${id}`).get()).data()!;
const noticesAbout = async (id: string) => (await db.collection("admins/chat-admin/notifications").get()).docs.filter((item) => item.id.includes(id)).length;
const emails = async (category: string) => (await db.collection("emailJobs").where("category", "==", category).get()).size;

beforeAll(async () => {
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  const functionsRequire = createRequire(resolve("functions/package.json"));
  const app = functionsRequire("firebase-admin/app");
  if (!app.getApps().length) app.initializeApp({projectId: "demo-lia-store-tests"});
  db = functionsRequire("firebase-admin/firestore").getFirestore("default");
  Object.assign(calls, await import("../../functions/src/callable/accountSupport"), await import("../../functions/src/callable/adminRequests"));
  const batch = db.batch();
  const put = (path: string, data: Record<string, unknown>) => batch.set(db.doc(path), data);
  put("admins/chat-admin", {email: "chat-admin@example.com", displayName: "Ada Private", role: "master_admin", isActive: true, permissions: {}});
  put("admins/chat-refunds", {email: "chat-refunds@example.com", role: "staff_admin", isActive: true, permissions: {refunds: "read"}});
  for (const uid of ["chat-owner", "chat-other"]) put(`users/${uid}`, {accountType: "store_owner", email: `${uid}@example.com`});
  put("users/chat-customer", {accountType: "customer", displayName: "Nia Cole", email: "chat-customer@example.com"});
  put("stores/chat-store", {ownerId: "chat-owner", name: "Chat Market"});
  await batch.commit();
}, 60_000);

describe("the support chat", () => {
  let id = "";

  it("goes back and forth between the store and LIA", async () => {
    id = (await ask<{requestId: string}>("chat-owner", "createAccountSupportRequest", {reason: "payments", message: "My money has not come."})).requestId;
    await ask("chat-admin", "addAdminAccountSupportInternalNote", {requestId: id, message: "Secret note"});
    await ask("chat-admin", "respondAdminAccountSupportRequest", {requestId: id, message: "We are looking."});
    await ask("chat-owner", "sendAccountSupportMessage", {requestId: id, message: "Thanks!"});
    const chat = await ask<Chat>("chat-owner", "getAccountSupportConversation", {requestId: id});
    expect(chat.messages.map(({message, fromLia}) => [message, fromLia])).toEqual([["My money has not come.", false], ["We are looking.", true], ["Thanks!", false]]);
    /* No private note, and nobody's name. */
    expect(JSON.stringify(chat)).not.toMatch(/Secret|Ada|chat-admin/);
    const admin = await ask<Chat>("chat-admin", "getAdminAccountSupportConversation", {requestId: id});
    expect(admin.messages.map(({message}) => message)).toContain("Secret note");
  });

  it("keeps a conversation private to its store", async () => {
    await expect(ask("chat-other", "getAccountSupportConversation", {requestId: id})).rejects.toThrow("not found");
    await expect(ask("chat-other", "sendAccountSupportMessage", {requestId: id, message: "Hello"})).rejects.toThrow("not found");
    expect((await ask<{conversations: unknown[]}>("chat-other", "getAccountSupportConversations")).conversations).toEqual([]);
    expect((await ask<{conversations: Array<{id: string}>}>("chat-owner", "getAccountSupportConversations")).conversations).toMatchObject([{id}]);
  });

  it("counts the wait from the first message without an answer, and tells administrators once", async () => {
    const since = (await saved(id)).updatedAt;
    const told = await noticesAbout(id);
    expect(told).toBe(1);
    await ask("chat-owner", "sendAccountSupportMessage", {requestId: id, message: "Any news?"});
    await ask("chat-admin", "assignAdminAccountSupportRequest", {requestId: id, assigneeId: "chat-admin"});
    expect((await saved(id)).updatedAt).toEqual(since);
    expect(await saved(id)).toMatchObject({status: "in_review", lastMessage: {from: "owner", text: "Any news?"}});
    expect(await noticesAbout(id)).toBe(told);
  });

  it("moves a finished chat to the history, where only LIA opens it again", async () => {
    const views = async () => Promise.all(["open", "history"].map(async (view) => (await ask<{conversations: Array<{id: string}>}>("chat-owner", "getAccountSupportConversations", {view})).conversations.map((item) => item.id)));
    expect(await views()).toEqual([[id], []]);
    await ask("chat-admin", "setAdminAccountSupportStatus", {requestId: id, done: true});
    expect(await views()).toEqual([[], [id]]);
    expect((await ask<Chat>("chat-owner", "getAccountSupportConversation", {requestId: id})).conversation.closed).toBe(true);
    /* An open chat follows this, so the box to write in goes away. */
    expect((await db.doc(`supportSignals/${id}`).get()).get("changedAt")).toBeTruthy();
    await expect(ask("chat-owner", "sendAccountSupportMessage", {requestId: id, message: "One more thing"})).rejects.toThrow("finished");
    await expect(ask("chat-admin", "respondAdminAccountSupportRequest", {requestId: id, message: "Too late"})).rejects.toThrow("Open it again");
    const history = async (ownerId: string) => (await ask<{requests: Row[]}>("chat-admin", "getAdminRequests", {view: "history", ownerId})).requests.map((item) => item.id);
    expect(await history("chat-owner")).toEqual([id]);
    expect(await history("chat-other")).toEqual([]);
    await ask("chat-admin", "setAdminAccountSupportStatus", {requestId: id, done: false});
    await ask("chat-owner", "sendAccountSupportMessage", {requestId: id, message: "One more thing"});
    expect((await saved(id)).status).toBe("in_review");
  });

  it("never emails about a chat, and every time about a question by email", async () => {
    await ask("chat-admin", "respondAdminAccountSupportRequest", {requestId: id, message: "Second answer"});
    const jobs = async () => (await db.collection("emailJobs").get()).docs.filter((job) => JSON.stringify(job.data()).includes(id)).length;
    expect(await jobs()).toBe(0);
    expect(await emails("admin_support")).toBe(0);
    /* The app from before people could choose. */
    const {requestId} = await ask<{requestId: string}>("chat-customer", "createAccountSupportRequest", {reason: "account", message: "How do I change my name?"});
    expect(await saved(requestId)).toMatchObject({ownerType: "customer", ownerName: "Nia Cole", channel: "email"});
    await ask("chat-admin", "respondAdminAccountSupportRequest", {requestId, message: "On your profile."});
    await ask("chat-admin", "respondAdminAccountSupportRequest", {requestId, message: "Under your picture."});
    expect(await emails("public_support")).toBe(2);
    await expect(ask("chat-customer", "sendAccountSupportMessage", {requestId, message: "Thanks"})).rejects.toThrow("by email");
    /* A store may choose email too. */
    const other = await ask<{requestId: string}>("chat-owner", "createAccountSupportRequest", {channel: "email", reason: "other", message: "Please write me an email."});
    await ask("chat-admin", "respondAdminAccountSupportRequest", {requestId: other.requestId, message: "Here it is."});
    expect(await emails("store_support")).toBe(1);
  });

  it("gives a customer the chat when they choose it", async () => {
    const {requestId} = await ask<{requestId: string}>("chat-customer", "createAccountSupportRequest", {channel: "chat", reason: "orders", message: "Where can I see my order?"});
    await ask("chat-admin", "respondAdminAccountSupportRequest", {requestId, message: "Under Orders."});
    await ask("chat-customer", "sendAccountSupportMessage", {requestId, message: "Found it"});
    expect((await ask<Chat>("chat-customer", "getAccountSupportConversation", {requestId})).messages.map(({message}) => message)).toEqual(["Where can I see my order?", "Under Orders.", "Found it"]);
    expect(await emails("public_support")).toBe(2);
  });

  it("gives every conversation its own number, also old ones, and finds it by that", async () => {
    await db.doc("accountSupportRequests/chat-old").set({ownerId: "chat-owner", ownerType: "store", ownerName: "Chat Market", status: "responded", message: "An old one", createdAt: daysAgo(400), updatedAt: daysAgo(400)});
    const list = async () => (await ask<{conversations: Array<{id: string; number: number}>}>("chat-owner", "getAccountSupportConversations")).conversations;
    /* Two pages at the same moment must agree. */
    const [one, two] = await Promise.all([list(), list()]);
    expect(one).toEqual(two);
    const together = await Promise.all(["A", "B", "C"].map((letter) => ask<{number: number}>("chat-other", "createAccountSupportRequest", {channel: "chat", reason: "other", message: `${letter} question at once`})));
    const numbers = [...one.map(({number}) => number), ...together.map(({number}) => number)];
    expect(new Set(numbers).size).toBe(numbers.length);
    expect(Math.min(...numbers)).toBeGreaterThanOrEqual(1001);
    const old = one.find((item) => item.id === "chat-old")!;
    expect((await ask<{requests: Row[]}>("chat-admin", "getAdminRequests", {number: old.number})).requests).toMatchObject([{id: "chat-old", number: old.number}]);
    expect((await ask<{requests: Row[]}>("chat-admin", "getAdminRequests", {number: 999_999})).requests).toEqual([]);
    await expect(ask("chat-refunds", "getAdminRequests", {number: old.number})).rejects.toThrow("permission");
  });
});

describe("every request in one list", () => {
  beforeAll(async () => {
    const batch = db.batch();
    const put = (path: string, data: Record<string, unknown>) => batch.set(db.doc(path), data);
    put("orders/list-order", {orderNumber: "LIA-LIST-1", customer: {name: "Sarah Moss"}});
    put("users/list-leaver", {accountType: "customer", displayName: "Lee Leaver"});
    for (let index = 0; index < 9; index += 1) {
      put(`refundClaims/list-${index}`, {status: "pending_review", orderId: "list-order", reason: "damaged_items", description: "Broken", createdAt: daysAgo(500 + index * 3)});
      put(`accountSupportRequests/list-${index}`, {status: index % 2 ? "open" : "in_review", ownerType: "public", ownerName: "Visitor", message: "Hi there", createdAt: daysAgo(900), updatedAt: daysAgo(501 + index * 3)});
      put(`accountDeletionRequests/list-${index}`, {status: index % 2 ? "pending_review" : "failed", ownerType: "customer", ownerId: "list-leaver", requestedAt: daysAgo(502 + index * 3)});
    }
    put("refundClaims/list-done", {status: "approved", orderId: "list-order", createdAt: daysAgo(1)});
    await batch.commit();
  });
  const all = async (uid: string, data: Record<string, unknown>) => {
    const pages: Row[][] = [];
    let cursor: string | null = null;
    do {
      const page: {requests: Row[]; nextCursor: string | null} = await ask(uid, "getAdminRequests", {...data, ...(cursor ? {cursor} : {})});
      pages.push(page.requests);
      cursor = page.nextCursor;
    } while (cursor && pages.length < 10);
    return pages;
  };

  it("starts with the longest wait, in pages, without losing or repeating any", async () => {
    const pages = await all("chat-admin", {});
    expect(pages[0]).toHaveLength(15);
    expect(pages[0].slice(0, 4).map(({type, id}) => `${type} ${id}`)).toEqual(["deletion list-8", "support list-8", "refund list-8", "deletion list-7"]);
    const ids = pages.flat().map(({type, id}) => `${type} ${id}`);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((id) => id.includes(" list-"))).toHaveLength(27);
    expect(ids).not.toContain("refund list-done");
  });
  it("says who asks", async () => {
    const [deletion, , refund] = (await all("chat-admin", {}))[0];
    expect(deletion.name).toBe("Lee Leaver");
    expect(refund).toMatchObject({name: "Sarah Moss", orderNumber: "LIA-LIST-1", message: "Broken"});
  });
  it("shows only what someone may open", async () => {
    expect(new Set((await all("chat-refunds", {})).flat().map(({type}) => type))).toEqual(new Set(["refund"]));
    await expect(ask("chat-refunds", "getAdminRequests", {type: "support"})).rejects.toThrow("permission");
    await expect(ask("chat-owner", "getAdminRequests")).rejects.toThrow();
    await expect(ask("chat-refunds", "getAdminAccountSupportConversation", {requestId: "list-1"})).rejects.toThrow("permission");
  });
  it("keeps what is answered apart, newest first", async () => {
    expect((await all("chat-admin", {view: "answered", type: "refund"})).flat()[0]).toMatchObject({id: "list-done"});
  });
});
