"use client";

/*
  Create or edit one saved option group ("Choose your protein"). Used by the
  Option groups page and by the Options section of a menu item. The server
  repeats every check below before saving.
*/

import {useState} from "react";
import {ArrowDown, ArrowUp, Plus, Trash2, X} from "lucide-react";
import {MENU_OPTION_LIMITS} from "@/config/storeKinds";
import {storeOptionGroupService} from "@/services/store/storeOptionGroupService";
import type {OptionChoice, OptionGroup, OptionGroupDraft} from "@/types/optionGroup";
import {optionGroupRule} from "@/types/optionGroup";

interface OptionGroupEditorProps {
  /* null creates a new group. */
  group: OptionGroup | null;
  onSaved: (group: OptionGroup) => void;
  onClose: () => void;
}

interface ChoiceRow extends Omit<OptionChoice, "price"> {
  key: string;
  priceInput: string;
}

let rowCounter = 0;
const newRow = (choice?: OptionChoice): ChoiceRow => ({
  key: `row-${rowCounter++}`,
  id: choice?.id,
  name: choice?.name ?? "",
  priceInput: choice && choice.price > 0 ? choice.price.toFixed(2) : "",
  available: choice?.available ?? true,
});

export function OptionGroupEditor({group, onSaved, onClose}: OptionGroupEditorProps) {
  const [name, setName] = useState(group?.name ?? "");
  const [rows, setRows] = useState<ChoiceRow[]>(() => group?.choices.length ? group.choices.map(newRow) : [newRow(), newRow()]);
  const [required, setRequired] = useState(group ? group.minSelections > 0 : true);
  const [minSelections, setMinSelections] = useState(group?.minSelections || 1);
  const [maxSelections, setMaxSelections] = useState(group?.maxSelections ?? 1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const filled = rows.filter((row) => row.name.trim());
  const choiceCount = Math.max(1, filled.length);
  const max = Math.min(maxSelections, choiceCount);
  const min = required ? Math.min(Math.max(1, minSelections), max) : 0;

  const update = (key: string, change: Partial<ChoiceRow>) => setRows((current) => current.map((row) => row.key === key ? {...row, ...change} : row));
  const move = (index: number, direction: -1 | 1) => setRows((current) => {
    const next = [...current];
    const target = index + direction;
    if (target < 0 || target >= next.length) return current;
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  });

  const save = async () => {
    setError("");
    if (!name.trim()) {setError("Give the group a name, for example \"Choose your protein\"."); return;}
    if (filled.length === 0) {setError("Add at least one choice."); return;}
    const names = filled.map((row) => row.name.trim().toLowerCase());
    if (new Set(names).size !== names.length) {setError("Two choices have the same name."); return;}
    const choices: OptionChoice[] = [];
    for (const row of filled) {
      const price = row.priceInput.trim() === "" ? 0 : Number(row.priceInput);
      if (!Number.isFinite(price) || price < 0 || price > MENU_OPTION_LIMITS.maxChoicePrice) {
        setError(`Extra price for "${row.name.trim()}" must be between $0 and $${MENU_OPTION_LIMITS.maxChoicePrice}.`);
        return;
      }
      choices.push({...(row.id ? {id: row.id} : {}), name: row.name.trim(), price: Math.round(price * 100) / 100, available: row.available});
    }
    const draft: OptionGroupDraft = {...(group ? {id: group.id} : {}), name: name.trim(), minSelections: min, maxSelections: max, choices};
    setSaving(true);
    try {
      onSaved({...await storeOptionGroupService.save(draft), usedByCount: group?.usedByCount, usedBy: group?.usedBy});
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The option group could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const countOptions = Array.from({length: choiceCount}, (_, index) => index + 1);

  return <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/45 sm:items-center sm:p-4" onClick={() => !saving && onClose()}>
    <div role="dialog" aria-modal="true" aria-labelledby="option-group-title" onClick={(event) => event.stopPropagation()} className="relative max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl">
      <button type="button" onClick={onClose} disabled={saving} className="absolute right-4 top-4 rounded-full p-2 text-gray-500 hover:bg-gray-100" aria-label="Close"><X className="h-5 w-5" /></button>
      <h2 id="option-group-title" className="pr-10 text-xl font-bold text-gray-900">{group ? "Edit option group" : "New option group"}</h2>
      <p className="mt-1 text-sm text-gray-500">{group?.usedByCount ? `Names and sold-out apply to all ${group.usedByCount} menu item${group.usedByCount === 1 ? "" : "s"} using this group. Prices here are the usual prices; an item with its own price for a choice keeps it. Each item keeps its own ticked choices and required setting.` : "List every choice once, like all your proteins. Each menu item then ticks the ones it offers."}</p>

      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

      <label htmlFor="option-group-name" className="mt-5 block text-sm font-medium text-gray-700">Group name *</label>
      <input id="option-group-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={MENU_OPTION_LIMITS.nameLength} placeholder="e.g., Choose your protein" className="mt-1 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 focus:ring-2 focus:ring-orange-500" />

      <div className="mt-5 rounded-xl border border-gray-200 p-4">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span><span className="block text-sm font-semibold text-gray-800">Customers must choose</span><span className="block text-xs text-gray-500">Starting setting when you add this group to an item. Each item can change it.</span></span>
          <input type="checkbox" checked={required} onChange={(event) => setRequired(event.target.checked)} className="h-5 w-5 accent-orange-600" />
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-gray-700">
          <span>Customers pick</span>
          {required && <><span>at least</span><select aria-label="At least" value={min} onChange={(event) => {const value = Number(event.target.value); setMinSelections(value); if (value > maxSelections) setMaxSelections(value);}} className="rounded-lg border border-gray-200 bg-white px-2 py-1.5">{countOptions.map((count) => <option key={count} value={count}>{count}</option>)}</select><span>and</span></>}
          <span>up to</span>
          <select aria-label="Up to" value={max} onChange={(event) => {const value = Number(event.target.value); setMaxSelections(value); if (value < minSelections) setMinSelections(value);}} className="rounded-lg border border-gray-200 bg-white px-2 py-1.5">{countOptions.map((count) => <option key={count} value={count}>{count}</option>)}</select>
        </div>
        <p className="mt-2 text-xs font-semibold text-orange-700">{optionGroupRule({minSelections: min, maxSelections: max})}</p>
      </div>

      <div className="mt-5">
        <div className="mb-2 grid grid-cols-[minmax(0,1fr)_6.5rem_auto] gap-2 text-xs font-semibold text-gray-500"><span>Choice</span><span>Extra price</span><span className="w-[7.5rem] text-right">Available</span></div>
        <div className="space-y-2">
          {rows.map((row, index) => <div key={row.key} className="grid grid-cols-[minmax(0,1fr)_6.5rem_auto] items-center gap-2">
            <input aria-label={`Choice ${index + 1} name`} value={row.name} onChange={(event) => update(row.key, {name: event.target.value})} maxLength={MENU_OPTION_LIMITS.nameLength} placeholder={index === 0 ? "e.g., Chicken" : "e.g., Beef"} className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm" />
            <div className="relative"><span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-gray-400">+$</span><input aria-label={`Choice ${index + 1} extra price`} type="number" min="0" step="0.01" inputMode="decimal" value={row.priceInput} onChange={(event) => update(row.key, {priceInput: event.target.value})} placeholder="0.00" className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-8 pr-2 text-sm" /></div>
            <div className="flex items-center justify-end gap-0.5">
              <label className="mr-1 flex cursor-pointer items-center" title={row.available ? "Available" : "Sold out"}><input type="checkbox" checked={row.available} onChange={(event) => update(row.key, {available: event.target.checked})} className="h-4 w-4 accent-green-600" aria-label={`${row.name || `Choice ${index + 1}`} available`} /></label>
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="rounded p-1 text-gray-400 hover:bg-gray-100 disabled:opacity-30" aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === rows.length - 1} className="rounded p-1 text-gray-400 hover:bg-gray-100 disabled:opacity-30" aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
              <button type="button" onClick={() => setRows((current) => current.length > 1 ? current.filter((item) => item.key !== row.key) : current)} disabled={rows.length === 1} className="rounded p-1 text-red-400 hover:bg-red-50 disabled:opacity-30" aria-label="Remove choice"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>)}
        </div>
        {rows.length < MENU_OPTION_LIMITS.choicesPerGroup && <button type="button" onClick={() => setRows((current) => [...current, newRow()])} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-orange-300 px-3 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50"><Plus className="h-4 w-4" />Add choice</button>}
        <p className="mt-2 text-xs text-gray-500">Leave the price empty for no extra charge. Untick Available when a choice is sold out for every item.</p>
      </div>

      <div className="mt-6 flex gap-3 border-t border-gray-100 pt-4">
        <button type="button" onClick={onClose} disabled={saving} className="flex-1 rounded-xl border border-gray-200 py-3 font-medium text-gray-600">Cancel</button>
        <button type="button" onClick={() => void save()} disabled={saving} className="flex-1 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 py-3 font-semibold text-white disabled:opacity-50">{saving ? "Saving…" : "Save group"}</button>
      </div>
    </div>
  </div>;
}
