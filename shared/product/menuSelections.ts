/*
 * Rules for picking restaurant options ("Choose your protein"). Display
 * only: checkout re-reads the restaurant's groups and prices the order.
 */
import type {CartItemChoice, MenuOptionGroup} from "../types/optionGroup";

/* Picked choice IDs per group ID. */
export type MenuSelections = Record<string, string[]>;

/* Groups that still need more picks. */
export function missingRequiredGroups(groups: MenuOptionGroup[], selections: MenuSelections): MenuOptionGroup[] {
  return groups.filter((group) => (selections[group.id]?.length ?? 0) < group.minSelections);
}

/*
 * Starting picks: a required group with exactly as many available choices
 * as must be picked is filled in, so customers aren't asked the obvious.
 */
export function initialMenuSelections(groups: MenuOptionGroup[]): MenuSelections {
  const selections: MenuSelections = {};
  groups.forEach((group) => {
    const available = group.choices.filter((choice) => choice.available);
    if (group.minSelections > 0 && available.length === group.minSelections) {
      selections[group.id] = available.map((choice) => choice.id);
    }
  });
  return selections;
}

/* One-pick groups swap the choice; others stop at their limit. */
export function toggleMenuChoice(
  group: MenuOptionGroup,
  selections: MenuSelections,
  choiceId: string,
): MenuSelections {
  const current = selections[group.id] ?? [];
  if (current.includes(choiceId)) {
    return {...selections, [group.id]: current.filter((id) => id !== choiceId)};
  }
  if (group.maxSelections === 1) return {...selections, [group.id]: [choiceId]};
  if (current.length >= group.maxSelections) return selections;
  return {...selections, [group.id]: [...current, choiceId]};
}

/* The picks as they appear on a cart line, in the restaurant's order. */
export function pickedMenuChoices(groups: MenuOptionGroup[], selections: MenuSelections): CartItemChoice[] {
  return groups.flatMap((group) => group.choices
    .filter((choice) => choice.available && selections[group.id]?.includes(choice.id))
    .map((choice) => ({
      groupId: group.id,
      choiceId: choice.id,
      groupName: group.name,
      name: choice.name,
      price: choice.price,
    })));
}
