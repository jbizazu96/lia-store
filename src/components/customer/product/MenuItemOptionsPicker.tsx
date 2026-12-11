"use client";

/*
|--------------------------------------------------------------------------
| Menu Item Options Picker
|--------------------------------------------------------------------------
|
| Shown on a restaurant item page. Customers pick from each option group
| ("Choose your protein", "Choose 2 sides", "Add extras") and can leave a
| short note. Groups that allow one pick act like radio buttons; groups
| that allow several act like checkboxes and stop at the limit. Sold-out
| choices are shown crossed out and can't be picked.
|
| Display only: checkout re-reads the restaurant's groups and prices the
| order on the server.
|
*/

import {Check} from "lucide-react";
import {MENU_OPTION_LIMITS} from "@/config/storeKinds";
import {optionGroupRule, type MenuOptionGroup} from "@/types/optionGroup";

/* Picked choice IDs per group ID. */
export type MenuSelections = Record<string, string[]>;

/* Groups that still need more picks. */
export function missingRequiredGroups(groups: MenuOptionGroup[], selections: MenuSelections): MenuOptionGroup[] {
  return groups.filter((group) => (selections[group.id]?.length ?? 0) < group.minSelections);
}

/*
 * Starting picks: a required group with exactly one available choice
 * that must be picked is filled in, so customers aren't asked the obvious.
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

interface MenuItemOptionsPickerProps {
  groups: MenuOptionGroup[];
  selections: MenuSelections;
  onSelectionsChange: (next: MenuSelections) => void;
  allowSpecialInstructions: boolean;
  specialInstructions: string;
  onSpecialInstructionsChange: (value: string) => void;
  /* Highlight required groups that are still empty. */
  showMissing: boolean;
  disabled?: boolean;
}

function formatExtra(price: number): string {
  return price > 0 ? `+$${price.toFixed(2)}` : "";
}

export function MenuItemOptionsPicker({
  groups,
  selections,
  onSelectionsChange,
  allowSpecialInstructions,
  specialInstructions,
  onSpecialInstructionsChange,
  showMissing,
  disabled = false,
}: MenuItemOptionsPickerProps) {
  const toggle = (group: MenuOptionGroup, choiceId: string) => {
    const current = selections[group.id] ?? [];
    let next: string[];
    if (current.includes(choiceId)) {
      next = current.filter((id) => id !== choiceId);
    } else if (group.maxSelections === 1) {
      next = [choiceId];
    } else if (current.length >= group.maxSelections) {
      return;
    } else {
      next = [...current, choiceId];
    }
    onSelectionsChange({...selections, [group.id]: next});
  };

  if (groups.length === 0 && !allowSpecialInstructions) return null;

  return (
    <div className="space-y-4">
      {groups.map((group) => {
        const picked = selections[group.id] ?? [];
        const missing = showMissing && picked.length < group.minSelections;
        const single = group.maxSelections === 1;
        const atLimit = !single && picked.length >= group.maxSelections;

        return (
          <fieldset
            key={group.id}
            id={`option-group-${group.id}`}
            className={`rounded-2xl border p-3 transition ${missing ? "border-red-300 bg-red-50/40" : "border-gray-200"}`}
          >
            <legend className="sr-only">{group.name}</legend>
            <div className="mb-2 flex items-start justify-between gap-3 px-1">
              <div className="min-w-0">
                <p className="text-base font-extrabold text-gray-900">{group.name}</p>
                <p className={`text-xs font-semibold ${missing ? "text-red-600" : "text-gray-500"}`}>
                  {missing ? "Please choose" : optionGroupRule(group)}
                  {!single && picked.length > 0 ? ` · ${picked.length} picked` : ""}
                </p>
              </div>
              {group.minSelections > 0 && (
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  picked.length >= group.minSelections ? "bg-green-50 text-green-700" : "bg-orange-50 text-orange-700"
                }`}>
                  {picked.length >= group.minSelections ? "Done" : "Required"}
                </span>
              )}
            </div>

            <div className="divide-y divide-gray-100">
              {group.choices.map((choice) => {
                const checked = picked.includes(choice.id);
                const blocked = disabled || !choice.available || (!checked && atLimit);
                return (
                  <label
                    key={choice.id}
                    className={`flex min-h-12 items-center gap-3 px-1 py-2 ${blocked ? "cursor-not-allowed" : "cursor-pointer"}`}
                  >
                    <input
                      type={single ? "radio" : "checkbox"}
                      name={`option-group-${group.id}`}
                      className="sr-only"
                      checked={checked}
                      disabled={blocked}
                      onChange={() => toggle(group, choice.id)}
                      onClick={(event) => {
                        /* Let customers clear an optional single pick by tapping it again. */
                        if (single && checked && group.minSelections === 0) {
                          event.preventDefault();
                          toggle(group, choice.id);
                        }
                      }}
                    />
                    <span
                      aria-hidden="true"
                      className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 transition ${
                        single ? "rounded-full" : "rounded-md"
                      } ${
                        checked
                          ? "border-orange-500 bg-orange-500 text-white"
                          : choice.available ? "border-gray-300 bg-white" : "border-gray-200 bg-gray-100"
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    </span>
                    <span className={`min-w-0 flex-1 text-sm ${
                      choice.available ? "font-semibold text-gray-900" : "text-gray-400 line-through"
                    } ${!choice.available || (!checked && atLimit) ? "opacity-70" : ""}`}>
                      {choice.name}
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-gray-600">
                      {choice.available ? formatExtra(choice.price) : <span className="text-xs font-bold text-gray-400 no-underline">Sold out</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}

      {allowSpecialInstructions && (
        <div className="rounded-2xl border border-gray-200 p-3">
          <label htmlFor="special-instructions" className="block px-1 text-base font-extrabold text-gray-900">
            Special instructions
          </label>
          <p className="px-1 text-xs font-semibold text-gray-500">Optional · the restaurant will try its best</p>
          <textarea
            id="special-instructions"
            value={specialInstructions}
            onChange={(event) => onSpecialInstructionsChange(event.target.value.slice(0, MENU_OPTION_LIMITS.specialInstructionsLength))}
            maxLength={MENU_OPTION_LIMITS.specialInstructionsLength}
            rows={2}
            disabled={disabled}
            placeholder="For example: no onions, extra spicy"
            className="mt-2 w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
          />
          <p className="px-1 text-right text-[11px] text-gray-400">
            {specialInstructions.length}/{MENU_OPTION_LIMITS.specialInstructionsLength}
          </p>
        </div>
      )}
    </div>
  );
}
