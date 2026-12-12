/*
|--------------------------------------------------------------------------
| Menu Option Groups
|--------------------------------------------------------------------------
|
| A restaurant's saved option group, such as "Choose your protein". Menu
| items attach groups by ID. The server validates and stores them; these
| types are for display and editing only.
|
*/

export interface OptionChoice {
  /* Missing until the server saves a new choice. */
  id?: string;
  name: string;
  /* Added to the item price, in dollars. */
  price: number;
  available: boolean;
}

export interface OptionGroup {
  id: string;
  name: string;
  /* 0 means optional; 1 or more means required. */
  minSelections: number;
  maxSelections: number;
  choices: OptionChoice[];
  /* Menu items using this group (names of the first 10). */
  usedByCount?: number;
  usedBy?: string[];
}

export type OptionGroupDraft = Omit<OptionGroup, "id" | "usedByCount" | "usedBy"> & {id?: string};

/* A choice copied onto an order item at purchase time. */
export interface OrderItemChoice {
  groupName: string;
  name: string;
  price: number;
}

/* "Required · pick 2", "Optional · up to 3". */
export function optionGroupRule(group: Pick<OptionGroup, "minSelections" | "maxSelections">): string {
  const {minSelections: min, maxSelections: max} = group;
  if (min === 0) return max === 1 ? "Optional · pick 1" : `Optional · up to ${max}`;
  if (min === max) return `Required · pick ${min}`;
  return `Required · pick ${min} to ${max}`;
}

/*
|--------------------------------------------------------------------------
| Customer Side
|--------------------------------------------------------------------------
|
| What customers see on a restaurant item, and what goes in their cart.
| Checkout re-reads the restaurant's groups and recomputes every price.
|
*/

export interface MenuOptionChoice {
  id: string;
  name: string;
  price: number;
  available: boolean;
}

export interface MenuOptionGroup {
  id: string;
  name: string;
  minSelections: number;
  maxSelections: number;
  choices: MenuOptionChoice[];
}

/* One picked choice on a cart line. Names and prices are for display. */
export interface CartItemChoice {
  groupId: string;
  choiceId: string;
  groupName: string;
  name: string;
  price: number;
}

function wholeNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isInteger(value) ? value : fallback;
}

/* Reads groups from the public product copy defensively. */
export function mapMenuOptionGroups(value: unknown): MenuOptionGroup[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    const group = raw as Record<string, unknown>;
    if (typeof group.id !== "string" || !group.id) return [];
    const choices = Array.isArray(group.choices) ? group.choices.flatMap((rawChoice) => {
      if (!rawChoice || typeof rawChoice !== "object") return [];
      const choice = rawChoice as Record<string, unknown>;
      if (typeof choice.id !== "string" || !choice.id || typeof choice.name !== "string") return [];
      return [{
        id: choice.id,
        name: choice.name,
        price: typeof choice.price === "number" && Number.isFinite(choice.price) ? Math.max(0, choice.price) : 0,
        available: choice.available !== false,
      }];
    }) : [];
    if (choices.length === 0) return [];
    return [{
      id: group.id,
      name: typeof group.name === "string" && group.name ? group.name : "Options",
      minSelections: Math.max(0, wholeNumber(group.minSelections, 0)),
      maxSelections: Math.max(1, wholeNumber(group.maxSelections, 1)),
      choices,
    }];
  });
}

/* A required group whose every choice is sold out blocks ordering. */
export function hasBlockedRequiredGroup(groups: MenuOptionGroup[]): boolean {
  return groups.some((group) =>
    group.minSelections > 0 &&
    group.choices.filter((choice) => choice.available).length < group.minSelections,
  );
}

/* Extra price of the picked choices, in dollars. */
export function choicesExtraPrice(choices: Pick<CartItemChoice, "price">[]): number {
  return Math.round(choices.reduce((total, choice) => total + choice.price * 100, 0)) / 100;
}

/*
 * Cart lines are keyed by product plus choices plus note, so "Jollof with
 * beef" and "Jollof with chicken" are separate lines. Items without
 * choices keep the product ID as their key, exactly as before.
 */
export function cartLineId(productId: string, choices: Pick<CartItemChoice, "groupId" | "choiceId">[], note = ""): string {
  const trimmed = note.trim();
  if (choices.length === 0 && !trimmed) return productId;
  const key = [
    ...choices.map((choice) => `${choice.groupId}:${choice.choiceId}`).sort(),
    trimmed.toLowerCase(),
  ].join("|");
  /* FNV-1a, twice with different seeds, for a short stable key. */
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
| A group is the shared list of choices and prices. Each menu item picks
| which choices it offers, whether the group is required there, and may
| set its own extra price for a choice. Must
| match applyItemOptionSetting in functions/src/services/store/
| optionGroupPolicy.ts.
|
*/

export interface ItemOptionSetting {
  choiceIds: string[];
  minSelections: number;
  maxSelections: number;
  /* This item's own extra price per choice ID, in dollars. Others use the group's price. */
  prices?: Record<string, number>;
}

export type ItemOptionSettings = Record<string, ItemOptionSetting>;

/* A new item starts with every choice and the group's own limits. */
export function defaultItemOptionSetting(group: Pick<OptionGroup, "choices" | "minSelections" | "maxSelections">): ItemOptionSetting {
  return {
    choiceIds: group.choices.flatMap((choice) => choice.id ? [choice.id] : []),
    minSelections: group.minSelections,
    maxSelections: group.maxSelections,
  };
}

/* The group as one item shows it; null when the item offers none of its choices. */
export function applyItemOptionSetting<T extends Pick<OptionGroup, "choices" | "minSelections" | "maxSelections">>(
  group: T,
  setting?: ItemOptionSetting,
): T | null {
  const choices = setting
    ? group.choices
      .filter((choice) => choice.id !== undefined && setting.choiceIds.includes(choice.id))
      .map((choice) => {
        const price = choice.id ? setting.prices?.[choice.id] : undefined;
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

/* Reads saved settings defensively. */
export function mapItemOptionSettings(value: unknown): ItemOptionSettings {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const settings: ItemOptionSettings = {};
  Object.entries(value as Record<string, unknown>).forEach(([groupId, raw]) => {
    if (!raw || typeof raw !== "object") return;
    const setting = raw as Record<string, unknown>;
    if (!Array.isArray(setting.choiceIds)) return;
    const choiceIds = setting.choiceIds.filter((id): id is string => typeof id === "string");
    const prices: Record<string, number> = {};
    if (setting.prices && typeof setting.prices === "object" && !Array.isArray(setting.prices)) {
      Object.entries(setting.prices as Record<string, unknown>).forEach(([choiceId, price]) => {
        if (choiceIds.includes(choiceId) && typeof price === "number" && Number.isFinite(price) && price >= 0) prices[choiceId] = price;
      });
    }
    settings[groupId] = {
      choiceIds,
      minSelections: typeof setting.minSelections === "number" ? setting.minSelections : 0,
      maxSelections: typeof setting.maxSelections === "number" ? setting.maxSelections : 1,
      ...(Object.keys(prices).length > 0 ? {prices} : {}),
    };
  });
  return settings;
}

/*
|--------------------------------------------------------------------------
| Item-Owned Options
|--------------------------------------------------------------------------
|
| Each menu item keeps its own copy of every group it uses: the group's
| name, the item's rule, and the item's own choices with the item's own
| prices. A saved group is only a starting list of choice names. `id` is
| the group the copy came from. Must match itemMenuOptions in
| functions/src/services/store/optionGroupPolicy.ts.
|
*/

export interface ItemMenuChoice {
  /* Missing until the server saves a choice added on this item. */
  id?: string;
  name: string;
  /* Added to the item price, in dollars. */
  price: number;
}

export interface ItemMenuOption {
  id: string;
  name: string;
  minSelections: number;
  maxSelections: number;
  choices: ItemMenuChoice[];
}

/* Reads an item's saved copy. undefined means the item was saved before copies existed. */
export function mapItemMenuOptions(value: unknown): ItemMenuOption[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    const group = raw as Record<string, unknown>;
    if (typeof group.id !== "string" || !Array.isArray(group.choices)) return [];
    const choices = group.choices.flatMap((rawChoice) => {
      if (!rawChoice || typeof rawChoice !== "object") return [];
      const choice = rawChoice as Record<string, unknown>;
      if (typeof choice.name !== "string" || !choice.name) return [];
      return [{
        ...(typeof choice.id === "string" ? {id: choice.id} : {}),
        name: choice.name,
        price: typeof choice.price === "number" && Number.isFinite(choice.price) ? Math.max(0, choice.price) : 0,
      }];
    });
    if (choices.length === 0) return [];
    const maxSelections = Math.min(Math.max(1, Number(group.maxSelections) || 1), choices.length);
    return [{
      id: group.id,
      name: typeof group.name === "string" && group.name ? group.name : "Options",
      minSelections: Math.min(Math.max(0, Number(group.minSelections) || 0), maxSelections),
      maxSelections,
      choices,
    }];
  });
}

/* Builds an older item's own copy from the saved groups it points at. */
export function legacyItemMenuOptions(groupIds: string[], groups: OptionGroup[], settings: ItemOptionSettings): ItemMenuOption[] {
  const byId = new Map(groups.map((group) => [group.id, group]));
  return groupIds.flatMap((groupId) => {
    const group = byId.get(groupId);
    const applied = group ? applyItemOptionSetting(group, settings[groupId]) : null;
    if (!group || !applied) return [];
    return [{
      id: group.id,
      name: group.name,
      minSelections: applied.minSelections,
      maxSelections: applied.maxSelections,
      choices: applied.choices.map((choice) => ({...(choice.id ? {id: choice.id} : {}), name: choice.name, price: choice.price})),
    }];
  });
}
