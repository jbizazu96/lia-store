"use client";

import {Check, CircleAlert} from "lucide-react";
import {MENU_OPTION_LIMITS} from "@/config/storeKinds";
import type {MenuOptionGroup} from "@/types/optionGroup";
import {toggleMenuChoice, type MenuSelections} from "../../../../shared/product/menuSelections";

interface MenuItemOptionsPickerProps {
  groups: MenuOptionGroup[];
  selections: MenuSelections;
  onSelectionsChange: (next: MenuSelections) => void;
  allowSpecialInstructions: boolean;
  specialInstructions: string;
  onSpecialInstructionsChange: (value: string) => void;
  /* Mark the required groups that are still empty. */
  showMissing: boolean;
  disabled?: boolean;
}

/* "Choose 1", "Choose 2 to 3" or "Choose up to 4". */
const rule = ({minSelections: least, maxSelections: most}: MenuOptionGroup) =>
  least === 0 ? `Choose up to ${most}` : least === most ? `Choose ${most}` : `Choose ${least} to ${most}`;

/**
 * What someone picks for a dish: circles where only one is possible, squares where
 * several are. Checkout reads the restaurant's choices and prices again.
 */
export function MenuItemOptionsPicker({
  groups, selections, onSelectionsChange, allowSpecialInstructions, specialInstructions, onSpecialInstructionsChange, showMissing, disabled = false,
}: MenuItemOptionsPickerProps) {
  const toggle = (group: MenuOptionGroup, choiceId: string) => onSelectionsChange(toggleMenuChoice(group, selections, choiceId));

  return (
    <div className="space-y-8">
      {groups.map((group) => {
        const picked = selections[group.id] ?? [];
        const required = group.minSelections > 0;
        const done = picked.length >= group.minSelections;
        const missing = showMissing && !done;
        const single = group.maxSelections === 1;
        const atLimit = !single && picked.length >= group.maxSelections;
        return (
          <fieldset key={group.id} id={`option-group-${group.id}`} aria-describedby={`option-rule-${group.id}`} className={`scroll-mt-24 ${missing ? "-mx-3 rounded-2xl bg-red-50 px-3 pt-3" : ""}`}>
            <legend className={`float-left w-full text-lg font-bold tracking-tight text-slate-900 ${missing ? "pt-3" : ""}`}>{group.name}</legend>
            <p id={`option-rule-${group.id}`} className="clear-both flex items-center gap-1.5 text-sm text-slate-600">
              {required ? (
                <span className={`flex items-center gap-1 font-semibold ${missing ? "text-red-700" : done ? "text-emerald-700" : "text-orange-800"}`}>
                  {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <CircleAlert className="h-4 w-4" aria-hidden="true" />}Required
                </span>
              ) : "Optional"}
              <span aria-hidden="true">•</span>{rule(group)}
            </p>
            <div className="mt-1 divide-y divide-slate-200/80">
              {group.choices.map((choice) => {
                const checked = picked.includes(choice.id);
                const blocked = disabled || !choice.available || (!checked && atLimit);
                return (
                  <label key={choice.id} className={`flex min-h-14 items-center gap-4 py-2.5 ${blocked ? "cursor-not-allowed" : "cursor-pointer"}`}>
                    <input
                      type={single ? "radio" : "checkbox"}
                      name={`option-group-${group.id}`}
                      className="peer sr-only"
                      checked={checked}
                      disabled={blocked}
                      onChange={() => toggle(group, choice.id)}
                      onClick={() => {
                        /* A chosen circle doesn't tell about a second press; an optional one can be cleared with it. */
                        if (single && checked && !required) toggle(group, choice.id);
                      }}
                    />
                    <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center border-2 transition peer-focus-visible:ring-2 peer-focus-visible:ring-orange-600 peer-focus-visible:ring-offset-2 ${single ? "rounded-full" : "rounded-md"} ${checked ? "border-orange-700 bg-orange-700 text-white" : blocked ? "border-slate-300 bg-stone-100" : "border-slate-500 bg-white"}`}>
                      {checked && (single ? <span className="h-2.5 w-2.5 rounded-full bg-white" /> : <Check className="h-4 w-4" strokeWidth={3} />)}
                    </span>
                    <span className="min-w-0 flex-1 text-[15px] leading-5">
                      <span className={`block ${choice.available ? blocked ? "text-slate-500" : "text-slate-900" : "text-slate-500 line-through"}`}>{choice.name}</span>
                      {!choice.available ? <span className="text-sm text-slate-500">Sold out</span> : choice.price > 0 && <span className="text-sm text-slate-600">+${choice.price.toFixed(2)}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}

      {allowSpecialInstructions && (
        <div>
          <label htmlFor="special-instructions" className="text-lg font-bold tracking-tight text-slate-900">Note for the restaurant</label>
          <p className="text-sm text-slate-600">Optional. The restaurant will try its best.</p>
          <textarea
            id="special-instructions"
            value={specialInstructions}
            onChange={(event) => onSpecialInstructionsChange(event.target.value)}
            maxLength={MENU_OPTION_LIMITS.specialInstructionsLength}
            rows={2}
            disabled={disabled}
            placeholder="For example: no onions, extra spicy"
            className="mt-2.5 w-full resize-none rounded-2xl bg-stone-100 px-4 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-600 focus:bg-white focus:ring-2 focus:ring-orange-600 sm:text-[15px]"
          />
        </div>
      )}
    </div>
  );
}
