/*
|--------------------------------------------------------------------------
| Option Group Policy
|--------------------------------------------------------------------------
|
| The rules every saved option group must follow. Kept free of Firestore
| so unit tests can check them directly.
|
*/

import {HttpsError} from "firebase-functions/v2/https";
import {MENU_OPTION_LIMITS} from "../../common/storeKinds";

export const OPTION_ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

export interface StoreOptionChoice {
  id: string;
  name: string;
  /* Added to the item price, in dollars. */
  price: number;
  available: boolean;
}

export interface StoreOptionGroup {
  id: string;
  name: string;
  /* 0 means optional; 1 or more means required. */
  minSelections: number;
  maxSelections: number;
  choices: StoreOptionChoice[];
}

export function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function text(value: unknown, maximum: number): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, maximum) : "";
}

export function wholeNumber(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isInteger(number) ? number : NaN;
}


/* Checks every rule and returns the group exactly as it will be saved. */
export function normalizedOptionGroup(value: unknown, newId: () => string): Omit<StoreOptionGroup, "id"> {
  const input = record(value);
  const name = text(input.name, MENU_OPTION_LIMITS.nameLength + 1);
  if (!name) throw new HttpsError("invalid-argument", "Give the option group a name, for example \"Choose your protein\".");
  if (name.length > MENU_OPTION_LIMITS.nameLength) throw new HttpsError("invalid-argument", `Keep the group name under ${MENU_OPTION_LIMITS.nameLength} characters.`);

  const rawChoices = Array.isArray(input.choices) ? input.choices : [];
  if (rawChoices.length === 0) throw new HttpsError("invalid-argument", "Add at least one choice to the group.");
  if (rawChoices.length > MENU_OPTION_LIMITS.choicesPerGroup) throw new HttpsError("invalid-argument", `A group can have up to ${MENU_OPTION_LIMITS.choicesPerGroup} choices.`);

  const seenNames = new Set<string>();
  const seenIds = new Set<string>();
  const choices = rawChoices.map((raw) => {
    const choice = record(raw);
    const choiceName = text(choice.name, MENU_OPTION_LIMITS.nameLength + 1);
    if (!choiceName) throw new HttpsError("invalid-argument", "Every choice needs a name.");
    if (choiceName.length > MENU_OPTION_LIMITS.nameLength) throw new HttpsError("invalid-argument", `Keep choice names under ${MENU_OPTION_LIMITS.nameLength} characters.`);
    const key = choiceName.toLowerCase();
    if (seenNames.has(key)) throw new HttpsError("invalid-argument", `"${choiceName}" is listed twice in this group.`);
    seenNames.add(key);

    const price = typeof choice.price === "number" ? choice.price : Number(choice.price ?? 0);
    if (!Number.isFinite(price) || price < 0 || price > MENU_OPTION_LIMITS.maxChoicePrice) {
      throw new HttpsError("invalid-argument", `Extra prices must be between $0 and $${MENU_OPTION_LIMITS.maxChoicePrice}.`);
    }

    /* Keep a choice's ID across edits so carts and past orders stay linked. */
    const requestedId = typeof choice.id === "string" ? choice.id : "";
    const id = OPTION_ID_PATTERN.test(requestedId) && !seenIds.has(requestedId) ? requestedId : newId();
    seenIds.add(id);
    return {id, name: choiceName, price: Math.round(price * 100) / 100, available: choice.available !== false};
  });

  const minSelections = wholeNumber(input.minSelections ?? 0);
  const maxSelections = wholeNumber(input.maxSelections ?? 1);
  if (!(minSelections >= 0) || !(maxSelections >= 1)) {
    throw new HttpsError("invalid-argument", "Choose how many items a customer picks: at least 0 and up to 1 or more.");
  }
  if (minSelections > maxSelections) throw new HttpsError("invalid-argument", "\"At least\" can't be more than \"up to\".");
  if (maxSelections > choices.length) throw new HttpsError("invalid-argument", `"Up to" can't be more than the ${choices.length} choices in the group.`);

  return {name, minSelections, maxSelections, choices};
}


/* Reads a saved group defensively; old or hand-edited data never crashes. */
export function storedOptionGroup(id: string, data: Record<string, unknown>): StoreOptionGroup {
  const choices = Array.isArray(data.choices) ? data.choices.map(record).map((choice) => ({
    id: text(choice.id, 40),
    name: text(choice.name, MENU_OPTION_LIMITS.nameLength),
    price: typeof choice.price === "number" && Number.isFinite(choice.price) ? Math.max(0, choice.price) : 0,
    available: choice.available !== false,
  })).filter((choice) => choice.id && choice.name) : [];
  return {
    id,
    name: text(data.name, MENU_OPTION_LIMITS.nameLength) || "Options",
    minSelections: Math.max(0, wholeNumber(data.minSelections) || 0),
    maxSelections: Math.max(1, wholeNumber(data.maxSelections) || 1),
    choices,
  };
}

/*
|--------------------------------------------------------------------------
| Customer Choices
|--------------------------------------------------------------------------
|
| A customer sends only group and choice IDs. Names and prices always come
| from the restaurant's saved groups, so a changed browser can't lower a
| price or invent a choice.
|
*/

export class MenuChoiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MenuChoiceError";
  }
}

export interface MenuChoiceSelection {
  groupId: string;
  choiceId: string;
}

export interface ResolvedMenuChoice {
  groupId: string;
  choiceId: string;
  groupName: string;
  name: string;
  /* Extra price in cents. */
  priceAmount: number;
}

const MAX_SELECTIONS = MENU_OPTION_LIMITS.groupsPerItem * MENU_OPTION_LIMITS.choicesPerGroup;

/* Checks the shape of the choices a browser sent. Missing means none. */
export function menuChoiceSelections(value: unknown): MenuChoiceSelection[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > MAX_SELECTIONS) throw new MenuChoiceError("The selected options are invalid.");
  const seen = new Set<string>();
  return value.map((entry) => {
    const selection = record(entry);
    const groupId = typeof selection.groupId === "string" ? selection.groupId : "";
    const choiceId = typeof selection.choiceId === "string" ? selection.choiceId : "";
    if (!OPTION_ID_PATTERN.test(groupId) || !OPTION_ID_PATTERN.test(choiceId)) throw new MenuChoiceError("The selected options are invalid.");
    const key = `${groupId}:${choiceId}`;
    if (seen.has(key)) throw new MenuChoiceError("The same option was picked twice.");
    seen.add(key);
    return {groupId, choiceId};
  });
}

/* Trims the note and caps its length. Empty means none. */
export function menuSpecialInstructions(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new MenuChoiceError("The special instructions are invalid.");
  const note = value.trim().replace(/\s+/g, " ");
  if (note.length > MENU_OPTION_LIMITS.specialInstructionsLength) {
    throw new MenuChoiceError(`Keep special instructions under ${MENU_OPTION_LIMITS.specialInstructionsLength} characters.`);
  }
  return note;
}

/*
 * Checks picks against the item's groups (in the item's order) and returns
 * the trusted choices plus their total extra price in cents. Every
 * required group must be filled; no group may go over its limit; sold-out
 * choices are refused.
 */
export function resolveMenuChoices(
  itemName: string,
  groups: StoreOptionGroup[],
  selections: MenuChoiceSelection[],
): {choices: ResolvedMenuChoice[]; extraAmount: number} {
  const groupsById = new Map(groups.map((group) => [group.id, group]));
  for (const selection of selections) {
    const group = groupsById.get(selection.groupId);
    if (!group) throw new MenuChoiceError(`The options for ${itemName} changed. Open the item and choose again.`);
    const choice = group.choices.find((entry) => entry.id === selection.choiceId);
    if (!choice) throw new MenuChoiceError(`The options for ${itemName} changed. Open the item and choose again.`);
    if (!choice.available) throw new MenuChoiceError(`${choice.name} is sold out for ${itemName}. Open the item and choose something else.`);
  }

  const choices: ResolvedMenuChoice[] = [];
  let extraAmount = 0;
  for (const group of groups) {
    const picked = selections.filter((selection) => selection.groupId === group.id);
    if (picked.length < group.minSelections) {
      throw new MenuChoiceError(`${itemName} needs a choice for "${group.name}". Open the item and choose again.`);
    }
    if (picked.length > group.maxSelections) {
      throw new MenuChoiceError(`Too many choices for "${group.name}" on ${itemName}.`);
    }
    /* Keep the restaurant's choice order so tickets read the same way. */
    for (const choice of group.choices) {
      if (!picked.some((selection) => selection.choiceId === choice.id)) continue;
      const priceAmount = Math.round(choice.price * 100);
      extraAmount += priceAmount;
      choices.push({groupId: group.id, choiceId: choice.id, groupName: group.name, name: choice.name, priceAmount});
    }
  }
  return {choices, extraAmount};
}

/*
 * The cart line key for a product with choices and a note. Must match
 * cartLineId in shared/types/optionGroup.ts (a unit test checks both).
 */
export function cartLineId(productId: string, choices: Pick<MenuChoiceSelection, "groupId" | "choiceId">[], note = ""): string {
  const trimmed = note.trim();
  if (choices.length === 0 && !trimmed) return productId;
  const key = [
    ...choices.map((choice) => `${choice.groupId}:${choice.choiceId}`).sort(),
    trimmed.toLowerCase(),
  ].join("|");
  const hash = (seed: number) => {
    let value = seed;
    for (let index = 0; index < key.length; index += 1) {
      value ^= key.charCodeAt(index);
      value = Math.imul(value, 16777619) >>> 0;
    }
    return value.toString(36);
  };
  return `${productId}--${hash(2166136261)}${hash(374761393)}`;
}

/*
|--------------------------------------------------------------------------
| Per-Item Settings
|--------------------------------------------------------------------------
|
| A saved group is the shared list of choices and prices ("Choose your
| protein": goat, beef, lamb, fish, chicken). Each menu item picks which
| of those choices it offers and whether the group is required there, so
| egusi soup can offer goat, beef, and lamb while potatoes offer fish and
| chicken. An item may also set its own extra price for a choice (goat
| +$3 on egusi soup, +$2 elsewhere); without one, the group's price
| applies. Sold-out stays on the group: beef that runs out is out for
| every dish.
|
*/

export interface ItemOptionSetting {
  /* Choices this item offers, by ID. */
  choiceIds: string[];
  minSelections: number;
  maxSelections: number;
  /* This item's own extra price per choice ID, in dollars. Others use the group's price. */
  prices?: Record<string, number>;
}

export type ItemOptionSettings = Record<string, ItemOptionSetting>;

/* Item prices for ticked choices only, rounded to cents; strict throws on a bad price. */
function itemChoicePrices(value: unknown, choiceIds: string[], strict: boolean): Record<string, number> | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "object" || Array.isArray(value)) {
    if (strict) throw new HttpsError("invalid-argument", "The option settings on this item are invalid.");
    return undefined;
  }
  const prices: Record<string, number> = {};
  for (const [choiceId, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!choiceIds.includes(choiceId)) continue;
    const price = typeof raw === "number" ? raw : Number.NaN;
    if (!Number.isFinite(price) || price < 0 || price > MENU_OPTION_LIMITS.maxChoicePrice) {
      if (strict) throw new HttpsError("invalid-argument", `Extra prices must be between $0 and $${MENU_OPTION_LIMITS.maxChoicePrice}.`);
      continue;
    }
    prices[choiceId] = Math.round(price * 100) / 100;
  }
  return Object.keys(prices).length > 0 ? prices : undefined;
}

/* Checks the settings a store sends with a menu item. Only attached groups are kept. */
export function itemOptionSettings(value: unknown, attachedGroupIds: string[]): ItemOptionSettings {
  if (value === undefined || value === null) return {};
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new HttpsError("invalid-argument", "The option settings on this item are invalid.");
  }
  const settings: ItemOptionSettings = {};
  for (const [groupId, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!attachedGroupIds.includes(groupId)) continue;
    const setting = record(raw);
    const choiceIds = Array.isArray(setting.choiceIds) ? setting.choiceIds : null;
    if (
      !choiceIds ||
      choiceIds.length > MENU_OPTION_LIMITS.choicesPerGroup ||
      choiceIds.some((id) => typeof id !== "string" || !OPTION_ID_PATTERN.test(id))
    ) {
      throw new HttpsError("invalid-argument", "The option settings on this item are invalid.");
    }
    const unique = [...new Set(choiceIds as string[])];
    if (unique.length === 0) {
      throw new HttpsError("invalid-argument", "Each option group on this item needs at least one choice ticked.");
    }
    const minSelections = wholeNumber(setting.minSelections ?? 0);
    const maxSelections = wholeNumber(setting.maxSelections ?? 1);
    if (!(minSelections >= 0) || !(maxSelections >= 1) || minSelections > maxSelections) {
      throw new HttpsError("invalid-argument", "\"At least\" can't be more than \"up to\" on this item's options.");
    }
    if (maxSelections > unique.length) {
      throw new HttpsError("invalid-argument", "\"Up to\" can't be more than the choices this item offers.");
    }
    const prices = itemChoicePrices(setting.prices, unique, true);
    settings[groupId] = prices ? {choiceIds: unique, minSelections, maxSelections, prices} : {choiceIds: unique, minSelections, maxSelections};
  }
  return settings;
}

/* Reads saved settings defensively; anything odd is ignored. */
export function storedItemOptionSettings(value: unknown): ItemOptionSettings {
  const settings: ItemOptionSettings = {};
  Object.entries(record(value)).forEach(([groupId, raw]) => {
    const setting = record(raw);
    if (!OPTION_ID_PATTERN.test(groupId) || !Array.isArray(setting.choiceIds)) return;
    const choiceIds = setting.choiceIds.filter((id): id is string => typeof id === "string");
    const prices = itemChoicePrices(setting.prices, choiceIds, false);
    settings[groupId] = {
      choiceIds,
      minSelections: wholeNumber(setting.minSelections),
      maxSelections: wholeNumber(setting.maxSelections),
      ...(prices ? {prices} : {}),
    };
  });
  return settings;
}

/*
 * The group as one item shows it: only that item's choices, with that
 * item's limits. Without settings the whole group applies as saved.
 * Returns null when the item offers none of the group's current choices.
 */
export function applyItemOptionSetting(group: StoreOptionGroup, setting?: ItemOptionSetting): StoreOptionGroup | null {
  const choices = setting
    ? group.choices
      .filter((choice) => setting.choiceIds.includes(choice.id))
      .map((choice) => {
        const price = setting.prices?.[choice.id];
        return typeof price === "number" && Number.isFinite(price) && price >= 0 ? {...choice, price} : choice;
      })
    : group.choices;
  if (choices.length === 0) return null;
  const wantedMax = setting && Number.isInteger(setting.maxSelections) ? setting.maxSelections : group.maxSelections;
  const wantedMin = setting && Number.isInteger(setting.minSelections) ? setting.minSelections : group.minSelections;
  const maxSelections = Math.min(Math.max(1, wantedMax), choices.length);
  const minSelections = Math.min(Math.max(0, wantedMin), maxSelections);
  return {...group, minSelections, maxSelections, choices};
}

export function applyItemOptionSettings(groups: StoreOptionGroup[], settings: ItemOptionSettings): StoreOptionGroup[] {
  return groups.flatMap((group) => {
    const applied = applyItemOptionSetting(group, settings[group.id]);
    return applied ? [applied] : [];
  });
}

/*
|--------------------------------------------------------------------------
| Item-Owned Options
|--------------------------------------------------------------------------
|
| Each menu item keeps its own copy of every group it uses, in
| products.menuOptions: the group's name, the item's rule, and the item's
| own choices with the item's own prices. A saved group is only a starting
| list of choice names; editing or deleting it never changes an item that
| already has its own copy. Checkout and the customer copy read this field.
|
| The copy's `id` is the group it came from, so "used by" counts still work.
|
*/

/* Checks the options a store sends with a menu item and returns them as saved. */
export function itemMenuOptions(value: unknown, newId: () => string): StoreOptionGroup[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > MENU_OPTION_LIMITS.groupsPerItem) {
    throw new HttpsError("invalid-argument", `An item can have up to ${MENU_OPTION_LIMITS.groupsPerItem} option groups.`);
  }
  const seenGroups = new Set<string>();
  return value.map((raw) => {
    const groupId = text(record(raw).id, 40);
    if (!OPTION_ID_PATTERN.test(groupId) || seenGroups.has(groupId)) {
      throw new HttpsError("invalid-argument", "The options on this item are invalid. Reload the page and try again.");
    }
    seenGroups.add(groupId);
    const group = normalizedOptionGroup(raw, newId);
    /* Sold-out is not tracked per item; untick a choice to stop offering it. */
    return {id: groupId, ...group, choices: group.choices.map((choice) => ({...choice, available: true}))};
  });
}

/* Reads an item's saved copy defensively; anything odd is left out. */
export function storedItemMenuOptions(value: unknown): StoreOptionGroup[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.slice(0, MENU_OPTION_LIMITS.groupsPerItem).flatMap((raw) => {
    const data = record(raw);
    const id = text(data.id, 40);
    if (!OPTION_ID_PATTERN.test(id) || seen.has(id)) return [];
    seen.add(id);
    const group = storedOptionGroup(id, data);
    if (group.choices.length === 0) return [];
    const maxSelections = Math.min(group.maxSelections, group.choices.length);
    return [{...group, maxSelections, minSelections: Math.min(group.minSelections, maxSelections)}];
  });
}
