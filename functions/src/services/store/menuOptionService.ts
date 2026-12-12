/*
|--------------------------------------------------------------------------
| Menu Option Service
|--------------------------------------------------------------------------
|
| The option groups one menu item offers. Used when the customer catalog
| copy is rebuilt and when checkout prices a cart, so both read them the
| same way.
|
| Items keep their own copy in products.menuOptions. Items saved before
| that still point at saved groups (optionGroupIds plus
| optionGroupSettings) until the store saves them again.
|
*/

import {getFirestore} from "firebase-admin/firestore";
import {MENU_OPTION_LIMITS} from "../../common/storeKinds";
import {
  OPTION_ID_PATTERN,
  applyItemOptionSettings,
  storedItemMenuOptions,
  storedItemOptionSettings,
  storedOptionGroup,
  type StoreOptionGroup,
} from "./optionGroupPolicy";

/* The item's attached group IDs, cleaned. Anything odd is ignored. */
export function attachedOptionGroupIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const ids = value.filter((id): id is string => typeof id === "string" && OPTION_ID_PATTERN.test(id));
  return [...new Set(ids)].slice(0, MENU_OPTION_LIMITS.groupsPerItem);
}

/* True when the item has its own copy of its options. */
export function hasOwnMenuOptions(product: Record<string, unknown>): boolean {
  return Array.isArray(product.menuOptions);
}

/*
 * Older items: saved groups in the item's order, filtered by the item's
 * settings. Groups deleted since are left out.
 */
export async function loadItemOptionGroups(storeId: string, groupIds: string[], itemSettings?: unknown): Promise<StoreOptionGroup[]> {
  if (!storeId || groupIds.length === 0) return [];
  const db = getFirestore("default");
  const snapshots = await db.getAll(
    ...groupIds.map((id) => db.collection("stores").doc(storeId).collection("optionGroups").doc(id)),
  );
  const groups = snapshots.flatMap((snapshot) => snapshot.exists ? [storedOptionGroup(snapshot.id, snapshot.data() ?? {})] : []);
  return applyItemOptionSettings(groups, storedItemOptionSettings(itemSettings));
}

/* The groups this item offers, in order. */
export async function itemMenuGroups(storeId: string, product: Record<string, unknown>): Promise<StoreOptionGroup[]> {
  if (hasOwnMenuOptions(product)) return storedItemMenuOptions(product.menuOptions);
  return loadItemOptionGroups(storeId, attachedOptionGroupIds(product.optionGroupIds), product.optionGroupSettings);
}
