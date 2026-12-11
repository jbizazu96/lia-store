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

