import {createRequire} from "node:module";
import {resolve} from "node:path";
import {beforeAll, expect, it, vi} from "vitest";

/* These tests write data, so they must never reach a real project. */
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_STORAGE_EMULATOR_HOST) throw new Error("Run this test with npm run test:rules, which starts the emulators.");

type Callable = {run: (request: unknown) => Promise<unknown>};
const administrator = {auth: {uid: "contract-admin", token: {email: "contracts@example.com", email_verified: true}}};
const calls: Record<string, Callable> = {};
const ask = async <T>(name: string, data: Record<string, unknown>, request = administrator) => await calls[name].run({...request, data}) as T;
const reserve = (storeId: string) => ask<{contractId: string; storagePath: string}>("prepareAdminStoreContractUpload", {storeId, fileName: "signed.pdf", sizeBytes: 9});
let db: import("firebase-admin/firestore").Firestore;
let bucket: ReturnType<import("firebase-admin/storage").Storage["bucket"]>;
let claims: Record<string, unknown> | undefined;

beforeAll(async () => {
  const functionsRequire = createRequire(resolve("functions/package.json"));
  const app = functionsRequire("firebase-admin/app");
  if (!app.getApps().length) app.initializeApp({projectId: "demo-lia-store-tests", storageBucket: "demo-lia-store-tests.appspot.com"});
  db = functionsRequire("firebase-admin/firestore").getFirestore("default");
  bucket = functionsRequire("firebase-admin/storage").getStorage().bucket();
  const auth = functionsRequire("firebase-admin/auth").getAuth();
  vi.spyOn(auth, "getUser").mockImplementation(async () => ({customClaims: claims}));
  vi.spyOn(auth, "setCustomUserClaims").mockImplementation(async (_uid, next) => {claims = next as typeof claims;});
  Object.assign(calls, await import("../../functions/src/callable/storeContracts"));
  await db.doc("admins/contract-admin").set({email: "contracts@example.com", role: "master_admin", isActive: true, permissions: {}});
  await Promise.all(["contract-store", "contract-full"].map((id) => db.doc(`stores/${id}`).set({name: "Sample", ownerId: "o1", status: "approved"})));
});

it("allows only the reserved contract, and only until it is saved", async () => {
  claims = {other: "kept"};
  const {contractId, storagePath} = await reserve("contract-store");
  expect(claims).toEqual({other: "kept", contractUploadId: contractId});

  await bucket.file(storagePath).save(Buffer.from("%PDF-1.7\n"), {resumable: false, metadata: {
    contentType: "application/pdf", metadata: {storeId: "contract-store", contractId, processingType: "store-contract-original"},
  }});
  await ask("finalizeAdminStoreContractUpload", {storeId: "contract-store", contractId});
  expect(claims).toEqual({other: "kept"});
  const {contracts} = await ask<{contracts: {id: string}[]}>("getAdminStoreContracts", {storeId: "contract-store"});
  expect(contracts.map(({id}) => id)).toEqual([contractId]);
});

it("gives no permission to someone who is not an administrator", async () => {
  claims = undefined;
  const stranger = {auth: {uid: "stranger", token: {email: "stranger@example.com", email_verified: true}}};
  await expect(ask("prepareAdminStoreContractUpload", {storeId: "contract-store", fileName: "a.pdf", sizeBytes: 9}, stranger)).rejects.toMatchObject({code: "permission-denied"});
  expect(claims).toBeUndefined();
});

it("frees the places of uploads that never finished, but keeps signed contracts", async () => {
  const contracts = db.collection("stores/contract-full/contracts");
  const fill = (name: string, count: number, data: object) => Promise.all(Array.from({length: count}, (_, index) =>
    contracts.doc(`${name}${index}`).set({storagePath: `stores/contract-full/contracts/${name}${index}.pdf`, ...data})));
  await fill("unfinished", 2, {status: "reserved", expiresAt: new Date(Date.now() - 1_000)});
  await fill("signed", 18, {status: "ready"});

  await reserve("contract-full");
  expect((await contracts.where("status", "==", "ready").get()).size).toBe(18);
  expect((await contracts.where("status", "==", "reserved").get()).size).toBe(1);
  await reserve("contract-full");
  await expect(reserve("contract-full")).rejects.toMatchObject({code: "resource-exhausted"});
});
