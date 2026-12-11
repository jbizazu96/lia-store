/*
|--------------------------------------------------------------------------
| Menu Option Service
|--------------------------------------------------------------------------
|
| Loads a restaurant's saved option groups for one menu item. Used when the
| customer catalog copy is rebuilt and when checkout prices a cart, so both
| read the same groups the same way.
|
*/

import {getFirestore} from "firebase-admin/firestore";
import {MENU_OPTION_LIMITS} from "../../common/storeKinds";
import {OPTION_ID_PATTERN, storedOptionGroup, type StoreOptionGroup} from "./optionGroupPolicy";

/* The item's attached group IDs, cleaned. Anything odd is ignored. */
export function attachedOptionGroupIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const ids = value.filter((id): id is string => typeof id === "string" && OPTION_ID_PATTERN.test(id));
  return [...new Set(ids)].slice(0, MENU_OPTION_LIMITS.groupsPerItem);
}

/* Groups in the item's order. Groups deleted since are left out. */
export async function loadItemOptionGroups(storeId: string, groupIds: string[]): Promise<StoreOptionGroup[]> {
  if (!storeId || groupIds.length === 0) return [];
  const db = getFirestore("default");
  const snapshots = await db.getAll(
    ...groupIds.map((id) => db.collection("stores").doc(storeId).collection("optionGroups").doc(id)),
  );
  return snapshots.flatMap((snapshot) => snapshot.exists ? [storedOptionGroup(snapshot.id, snapshot.data() ?? {})] : []);
}
