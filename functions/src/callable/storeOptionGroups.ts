/*
|--------------------------------------------------------------------------
| Store Option Groups
|--------------------------------------------------------------------------
|
| Restaurants build option groups once ("Choose your protein", "Choose 2
| sides", "Add extras") and attach them to menu items. Groups are private
| store data at stores/{storeId}/optionGroups/{groupId}; Firestore rules
| give browsers no access, so every read and write passes through here.
|
| A group is a starting list of choice names. Each menu item keeps its own
| copy (products.menuOptions) with its own choices, prices, and rule, so
| editing or deleting a group never changes an item that has its copy.
| Older items that still point at a group (no menuOptions yet) are
| refreshed here until the store saves them again.
|
*/

import * as admin from "firebase-admin";
import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {enforceCallableAbuseProtection} from "../security/callableAbuseProtection";
import {requireStoreWorkspaceAccess} from "../services/store/storeAccessService";
import {MENU_OPTION_LIMITS, resolveStoreKind} from "../common/storeKinds";
import {OPTION_ID_PATTERN, normalizedOptionGroup, record, storedOptionGroup, text} from "../services/store/optionGroupPolicy";
import {synchronizeProductPublicProfile} from "../triggers/productPublicProfileSync";

if (admin.apps.length === 0) {
  admin.initializeApp();
}

const db = getFirestore("default");

function optionGroups(storeId: string) {
  return db.collection("stores").doc(storeId).collection("optionGroups");
}

async function requireRestaurant(uid: string, level: "read" | "write") {
  const {store} = await requireStoreWorkspaceAccess(uid, "products", level);
  if (resolveStoreKind(store.data()?.storeKind) !== "restaurant") {
    throw new HttpsError("failed-precondition", "Option groups are available for restaurants.");
  }
  return store;
}

/* Menu items using each group, for the list and the delete warning. */
async function groupUsage(storeId: string): Promise<Map<string, string[]>> {
  const products = await db.collection("products")
    .where("storeId", "==", storeId)
    .select("name", "optionGroupIds", "isArchived")
    .get();
  const usage = new Map<string, string[]>();
  products.docs.forEach((product) => {
    const data = product.data();
    if (data.isArchived === true || !Array.isArray(data.optionGroupIds)) return;
    data.optionGroupIds.forEach((groupId: unknown) => {
      if (typeof groupId !== "string") return;
      const names = usage.get(groupId) ?? [];
      names.push(text(data.name, 200) || "Unnamed item");
      usage.set(groupId, names);
    });
  });
  return usage;
}

/*
 * Keeps only IDs of this store's saved groups, in order. Used when a menu
 * item is saved: an item can never point at another store's group, and a
 * group deleted while the form was open is simply dropped.
 */
export async function existingStoreOptionGroupIds(storeId: string, ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const snapshots = await db.getAll(...ids.map((id) => optionGroups(storeId).doc(id)));
  return ids.filter((_, index) => snapshots[index].exists);
}

/* Older items that still read this group directly (no copy of their own). */
async function itemsReadingGroup(storeId: string, groupId: string) {
  const products = await db.collection("products").where("optionGroupIds", "array-contains", groupId).select("storeId", "menuOptions").get();
  return products.docs.filter((product) => product.data().storeId === storeId && !Array.isArray(product.data().menuOptions));
}

/* Rebuilds the customer copy of older items that read this group directly. */
async function refreshItemsUsingGroup(storeId: string, groupId: string): Promise<void> {
  const ids = (await itemsReadingGroup(storeId, groupId)).map((product) => product.id);
  for (let index = 0; index < ids.length; index += 10) {
    await Promise.all(ids.slice(index, index + 10).map((id) => synchronizeProductPublicProfile(id)));
  }
}

export const getStoreOptionGroups = onCall({region: "us-central1"}, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to view option groups.");
  const store = await requireRestaurant(request.auth.uid, "read");
  const [snapshot, usage] = await Promise.all([
    optionGroups(store.id).limit(MENU_OPTION_LIMITS.groupsPerStore).get(),
    groupUsage(store.id),
  ]);
  const groups = snapshot.docs
    .map((document) => {
      const names = usage.get(document.id) ?? [];
      return {...storedOptionGroup(document.id, document.data()), usedByCount: names.length, usedBy: names.slice(0, 10)};
    })
    .sort((first, second) => first.name.localeCompare(second.name));
  return {groups};
});

export const mutateStoreOptionGroup = onCall({region: "us-central1"}, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to manage option groups.");
  const uid = request.auth.uid;
  const store = await requireRestaurant(uid, "write");
  const input = record(request.data);
  const action = text(input.action, 40);
  await enforceCallableAbuseProtection({
    operation: "store-option-group-write",
    uid,
    appCheckVerified: Boolean(request.app),
    maximumRequests: 120,
    windowSeconds: 600,
  });

  if (action === "save") {
    const group = normalizedOptionGroup(input.group, () => db.collection("_").doc().id);
    const requestedId = text(record(input.group).id, 40);
    const collection = optionGroups(store.id);
    const existingGroups = await collection.select("normalizedName").limit(MENU_OPTION_LIMITS.groupsPerStore + 1).get();
    const normalizedName = group.name.toLowerCase();
    if (existingGroups.docs.some((document) => document.id !== requestedId && document.data().normalizedName === normalizedName)) {
      throw new HttpsError("already-exists", `You already have a group called "${group.name}". Use it, or give this one a different name.`);
    }

    if (requestedId) {
      if (!OPTION_ID_PATTERN.test(requestedId)) throw new HttpsError("invalid-argument", "The option group is invalid.");
      const reference = collection.doc(requestedId);
      if (!(await reference.get()).exists) throw new HttpsError("not-found", "This option group was deleted. Reload the page.");
      await reference.update({...group, normalizedName, updatedAt: FieldValue.serverTimestamp(), updatedBy: uid});
      await refreshItemsUsingGroup(store.id, requestedId);
      return {group: {id: requestedId, ...group}};
    }

    if (existingGroups.size >= MENU_OPTION_LIMITS.groupsPerStore) {
      throw new HttpsError("resource-exhausted", `A restaurant can have up to ${MENU_OPTION_LIMITS.groupsPerStore} option groups.`);
    }
    const reference = collection.doc();
    await reference.create({...group, normalizedName, createdAt: FieldValue.serverTimestamp(), createdBy: uid, updatedAt: FieldValue.serverTimestamp(), updatedBy: uid});
    return {group: {id: reference.id, ...group}};
  }

  const groupId = text(input.groupId, 40);
  if (!OPTION_ID_PATTERN.test(groupId)) throw new HttpsError("invalid-argument", "Choose an option group.");
  const reference = optionGroups(store.id).doc(groupId);

  if (action === "set_choice_available") {
    const choiceId = text(input.choiceId, 40);
    const available = input.available === true;
    await db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(reference);
      if (!snapshot.exists) throw new HttpsError("not-found", "This option group was deleted. Reload the page.");
      const group = storedOptionGroup(snapshot.id, snapshot.data() ?? {});
      if (!group.choices.some((choice) => choice.id === choiceId)) throw new HttpsError("not-found", "That choice was removed. Reload the page.");
      transaction.update(reference, {
        choices: group.choices.map((choice) => choice.id === choiceId ? {...choice, available} : choice),
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: uid,
      });
    });
    await refreshItemsUsingGroup(store.id, groupId);
    return {success: true};
  }

  if (action === "delete") {
    if (!(await reference.get()).exists) return {success: true, itemsUpdated: 0};
    /* Items with their own copy keep their options; only older items lose the group. */
    const owned = await itemsReadingGroup(store.id, groupId);
    const writer = db.bulkWriter();
    owned.forEach((product) => writer.update(product.ref, {
      optionGroupIds: FieldValue.arrayRemove(groupId),
      updatedAt: FieldValue.serverTimestamp(),
    }));
    writer.delete(reference);
    await writer.close();
    /* The product triggers also run; this makes the customer copy current now. */
    await Promise.all(owned.map((product) => synchronizeProductPublicProfile(product.id)));
    return {success: true, itemsUpdated: owned.length};
  }

  throw new HttpsError("invalid-argument", "The option group action is invalid.");
});
