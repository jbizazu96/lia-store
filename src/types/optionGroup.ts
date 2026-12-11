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
