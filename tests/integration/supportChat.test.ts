import {createRequire} from "node:module";
import {resolve} from "node:path";
import {beforeAll, describe, expect, it, vi} from "vitest";

/* These tests write data, so they must never reach a real project. */
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run this test with npm run test:rules, which starts the emulator.");

type Callable = {run: (request: unknown) => Promise<unknown>};
type Row = {type: string; id: string; name: string; message: string; orderNumber: string};
type Chat = {conversation: {closed: boolean}; messages: Array<{message: string; fromLia: boolean}>};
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

  it("opens again when the store writes after it was closed", async () => {
    await ask("chat-admin", "setAdminAccountSupportStatus", {requestId: id, done: true});
    expect((await ask<Chat>("chat-owner", "getAccountSupportConversation", {requestId: id})).conversation.closed).toBe(true);
    await ask("chat-owner", "sendAccountSupportMessage", {requestId: id, message: "One more thing"});
    expect((await saved(id)).status).toBe("in_review");
  });

  it("emails a store once for several answers, and a customer every time", async () => {
    await ask("chat-admin", "respondAdminAccountSupportRequest", {requestId: id, message: "Second answer"});
    expect(await emails("store_support")).toBe(1);
    const {requestId} = await ask<{requestId: string}>("chat-customer", "createAccountSupportRequest", {reason: "account", message: "How do I change my name?"});
    expect(await saved(requestId)).toMatchObject({ownerType: "customer", ownerName: "Nia Cole"});
    await ask("chat-admin", "respondAdminAccountSupportRequest", {requestId, message: "On your profile."});
    await ask("chat-admin", "respondAdminAccountSupportRequest", {requestId, message: "Under your picture."});
    expect(await emails("public_support")).toBe(2);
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
