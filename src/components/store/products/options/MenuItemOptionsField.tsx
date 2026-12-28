"use client";

/*
  The Options section of a restaurant menu item.

  Every option on this item belongs to this item only. Adding a saved group
  ("Choose your protein") copies its choice names as a starting list; the
  store then ticks the choices this item offers, sets this item's prices,
  adds or removes choices, and sets this item's rule. Nothing here changes
  the saved group or any other item, and editing a saved group later never
  changes this item.
*/

import {useEffect, useState} from "react";
import Link from "next/link";
import {ArrowDown, ArrowUp, ListPlus, LoaderCircle, Plus, Trash2, X} from "lucide-react";
import {MENU_OPTION_LIMITS} from "@/config/storeKinds";
import {storeOptionGroupService} from "@/services/store/storeOptionGroupService";
import {
  legacyItemMenuOptions,
  optionGroupRule,
  type ItemMenuOption,
  type ItemOptionSettings,
  type OptionGroup,
} from "@/types/optionGroup";
import {OptionGroupEditor} from "./OptionGroupEditor";

interface MenuItemOptionsFieldProps {
  /* This item's own options. undefined for an older item not converted yet. */
  menuOptions: ItemMenuOption[] | undefined;
  onMenuOptionsChange: (options: ItemMenuOption[]) => void;
  /* Older items: the groups and settings they pointed at, used once to build their own copy. */
  legacyGroupIds: string[];
  legacySettings: ItemOptionSettings;
  allowSpecialInstructions: boolean;
  onAllowSpecialInstructionsChange: (allowed: boolean) => void;
  disabled?: boolean;
}

const priceText = (price: number) => price > 0 ? price.toFixed(2) : "";

function choiceSummary(option: ItemMenuOption): string {
  return option.choices.map((choice) => `${choice.name}${choice.price > 0 ? ` +$${choice.price.toFixed(2)}` : ""}`).join(" · ");
}

interface ChoiceRow {
  key: string;
  id?: string;
  name: string;
  priceInput: string;
  offered: boolean;
  /* Added on this item, not in the saved group: removed with the bin. */
  itemOnly: boolean;
  /* Typed in this popup and not saved yet: the name can still be edited. */
  draft: boolean;
}

let rowCounter = 0;
const rowKey = () => `row-${rowCounter++}`;

/* This item's choices first, in its order, then the group's other choices as "Not offered". */
function initialRows(option: ItemMenuOption, template: OptionGroup | undefined): ChoiceRow[] {
  const templateIds = new Set((template?.choices ?? []).flatMap((choice) => choice.id ? [choice.id] : []));
  const offeredIds = new Set(option.choices.flatMap((choice) => choice.id ? [choice.id] : []));
  const offeredNames = new Set(option.choices.map((choice) => choice.name.toLowerCase()));
  const offered = option.choices.map((choice): ChoiceRow => ({
    key: rowKey(),
    id: choice.id,
    name: choice.name,
    priceInput: priceText(choice.price),
    offered: true,
    itemOnly: !choice.id || !templateIds.has(choice.id),
    draft: false,
  }));
  const notOffered = (template?.choices ?? [])
    .filter((choice) => !(choice.id && offeredIds.has(choice.id)) && !offeredNames.has(choice.name.toLowerCase()))
    .map((choice): ChoiceRow => ({key: rowKey(), id: choice.id, name: choice.name, priceInput: "", offered: false, itemOnly: false, draft: false}));
  return [...offered, ...notOffered];
}

/* Popup where the store sets this item's choices, prices, and rule for one group. */
function ItemOptionDialog({option, template, isNew, onSave, onClose}: {
  option: ItemMenuOption;
  template: OptionGroup | undefined;
  isNew: boolean;
  onSave: (option: ItemMenuOption) => void;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<ChoiceRow[]>(() => initialRows(option, template));
  const [minDraft, setMinDraft] = useState(option.minSelections);
  const [maxDraft, setMaxDraft] = useState(option.maxSelections);
  const [error, setError] = useState("");

  const offeredRows = rows.filter((row) => row.offered && row.name.trim());
  const offeredCount = offeredRows.length;
  const maxSelections = Math.min(Math.max(1, maxDraft), Math.max(1, offeredCount));
  const minSelections = Math.min(Math.max(0, minDraft), maxSelections);
  const required = minSelections > 0;
  const counts = Array.from({length: Math.max(1, offeredCount)}, (_, index) => index + 1);
  const roomForMore = rows.filter((row) => row.offered).length < MENU_OPTION_LIMITS.choicesPerGroup;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {if (event.key === "Escape") onClose();};
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const update = (key: string, change: Partial<ChoiceRow>) => {
    setError("");
    setRows((current) => current.map((row) => row.key === key ? {...row, ...change} : row));
  };

  const save = () => {
    setError("");
    if (offeredCount === 0) {setError("Tick or add at least one choice for this item."); return;}
    if (offeredCount > MENU_OPTION_LIMITS.choicesPerGroup) {setError(`An item can offer up to ${MENU_OPTION_LIMITS.choicesPerGroup} choices in one group.`); return;}
    const names = offeredRows.map((row) => row.name.trim().toLowerCase());
    if (new Set(names).size !== names.length) {setError("Two choices have the same name."); return;}
    const choices: ItemMenuOption["choices"] = [];
    for (const row of offeredRows) {
      const text = row.priceInput.trim();
      const price = text === "" ? 0 : Number(text);
      if (!Number.isFinite(price) || price < 0 || price > MENU_OPTION_LIMITS.maxChoicePrice) {
        setError(`The price for "${row.name.trim()}" must be between $0 and $${MENU_OPTION_LIMITS.maxChoicePrice}.`);
        return;
      }
      choices.push({...(row.id ? {id: row.id} : {}), name: row.name.trim(), price: Math.round(price * 100) / 100});
    }
    onSave({id: option.id, name: option.name, minSelections, maxSelections, choices});
  };

  return <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/45 sm:items-center sm:p-4" onClick={onClose}>
    <div role="dialog" aria-modal="true" aria-labelledby="item-option-title" onClick={(event) => event.stopPropagation()} className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl">
      <button type="button" onClick={onClose} className="absolute right-4 top-4 rounded-full p-2 text-gray-500 hover:bg-gray-100" aria-label="Close"><X className="h-5 w-5" /></button>
      <h2 id="item-option-title" className="pr-10 text-lg font-bold text-gray-900">{option.name}</h2>
      <p className="mt-1 text-sm text-gray-500">For this item only. Tick the choices customers can pick and set their prices. Leave a price empty for no extra charge.</p>
      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

      <ul className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200">
        {rows.map((row, index) => <li key={row.key} className="flex items-center gap-2 px-3 py-2 text-sm">
          {row.itemOnly
            ? <span className="flex min-w-0 flex-1 items-center gap-3">
              <input type="checkbox" checked readOnly disabled className="h-4 w-4 shrink-0 accent-orange-600" aria-hidden="true" />
              {row.draft
                ? <input aria-label={`New choice ${index + 1} name`} value={row.name} onChange={(event) => update(row.key, {name: event.target.value})} maxLength={MENU_OPTION_LIMITS.nameLength} placeholder="e.g., Chicken" className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm" />
                : <span className="min-w-0 flex-1 truncate text-gray-800">{row.name}</span>}
            </span>
            : <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-0.5">
              <input type="checkbox" checked={row.offered} onChange={(event) => update(row.key, {offered: event.target.checked})} className="h-4 w-4 shrink-0 accent-orange-600" />
              <span className={`min-w-0 flex-1 truncate ${row.offered ? "text-gray-800" : "text-gray-400"}`}>{row.name}</span>
            </label>}
          {row.offered ? <div className="relative w-24 shrink-0">
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-gray-400">+$</span>
            <input aria-label={`${row.name || "New choice"} price on this item`} type="number" min="0" max={MENU_OPTION_LIMITS.maxChoicePrice} step="0.01" inputMode="decimal" value={row.priceInput} onChange={(event) => update(row.key, {priceInput: event.target.value})} placeholder="0.00" className="w-full rounded-lg border border-gray-200 bg-white py-1.5 pl-8 pr-2 text-sm" />
          </div> : <span className="w-24 shrink-0 text-right text-xs text-gray-400">Not offered</span>}
          {row.itemOnly
            ? <button type="button" onClick={() => setRows((current) => current.filter((item) => item.key !== row.key))} className="shrink-0 rounded p-1 text-red-400 hover:bg-red-50" aria-label={`Delete ${row.name || "new choice"} from this item`}><Trash2 className="h-4 w-4" /></button>
            : <span className="w-6 shrink-0" />}
        </li>)}
      </ul>
      {roomForMore && <button type="button" onClick={() => setRows((current) => [...current, {key: rowKey(), name: "", priceInput: "", offered: true, itemOnly: true, draft: true}])} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"><Plus className="h-4 w-4" />Add choice</button>}

      <div className="mt-4 rounded-xl border border-gray-200 p-3">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="text-sm font-semibold text-gray-800">Customers must choose</span>
          <input type="checkbox" checked={required} onChange={(event) => setMinDraft(event.target.checked ? 1 : 0)} className="h-5 w-5 accent-orange-600" />
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-sm text-gray-700">
          {required && <><span>At least</span><select aria-label="At least" value={minSelections} onChange={(event) => {const value = Number(event.target.value); setMinDraft(value); if (value > maxSelections) setMaxDraft(value);}} className="rounded-lg border border-gray-200 bg-white px-2 py-1">{counts.map((count) => <option key={count} value={count}>{count}</option>)}</select><span>and</span></>}
          <span>{required ? "up to" : "Up to"}</span>
          <select aria-label="Up to" value={maxSelections} onChange={(event) => {const value = Number(event.target.value); setMaxDraft(value); if (value < minSelections) setMinDraft(value);}} className="rounded-lg border border-gray-200 bg-white px-2 py-1">{counts.map((count) => <option key={count} value={count}>{count}</option>)}</select>
        </div>
        <p className="mt-2 text-xs text-gray-500">{optionGroupRule({minSelections, maxSelections})}</p>
      </div>

      <div className="mt-5 flex gap-3">
        <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">Cancel</button>
        <button type="button" onClick={save} className="flex-1 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700">{isNew ? "Add to item" : "Save"}</button>
      </div>
    </div>
  </div>;
}

export function MenuItemOptionsField({menuOptions, onMenuOptionsChange, legacyGroupIds, legacySettings, allowSpecialInstructions, onAllowSpecialInstructionsChange, disabled = false}: MenuItemOptionsFieldProps) {
  const [groups, setGroups] = useState<OptionGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(false);
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<{option: ItemMenuOption; isNew: boolean} | null>(null);

  useEffect(() => {
    let active = true;
    storeOptionGroupService.list()
      .then((result) => {if (active) setGroups(result);})
      .catch((reason) => {if (active) setError(reason instanceof Error ? reason.message : "Option groups could not be loaded.");})
      .finally(() => {if (active) setLoading(false);});
    return () => {active = false;};
  }, []);

  /* An older item gets its own copy once, built from the groups it pointed at. */
  useEffect(() => {
    if (menuOptions === undefined && !loading && !error) {
      onMenuOptionsChange(legacyItemMenuOptions(legacyGroupIds, groups, legacySettings));
    }
  }, [menuOptions, loading, error, groups, legacyGroupIds, legacySettings, onMenuOptionsChange]);

  const options = menuOptions ?? [];
  /* Until an older item is converted, editing would lose its options. */
  const locked = disabled || menuOptions === undefined;
  const byId = new Map(groups.map((group) => [group.id, group]));
  const available = groups.filter((group) => !options.some((option) => option.id === group.id));
  const full = options.length >= MENU_OPTION_LIMITS.groupsPerItem;

  const startAdding = (group: OptionGroup) => {
    setPicking(false);
    setOpen({isNew: true, option: {id: group.id, name: group.name, minSelections: group.minSelections, maxSelections: group.maxSelections, choices: []}});
  };

  const saveOption = (option: ItemMenuOption) => {
    const exists = options.some((item) => item.id === option.id);
    onMenuOptionsChange(exists ? options.map((item) => item.id === option.id ? option : item) : [...options, option]);
    setOpen(null);
  };

  const move = (index: number, direction: -1 | 1) => {
    const next = [...options];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onMenuOptionsChange(next);
  };

  return <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 className="text-base font-semibold text-slate-900">Options</h3>
        <p className="mt-1 text-sm text-gray-500">Proteins, sides, and extras customers choose for this item. Tap a group to set this item&apos;s choices and prices.</p>
      </div>
      <Link href="/store/products/options" className="text-sm font-semibold text-orange-600 hover:text-orange-700">Manage option groups</Link>
    </div>

    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}{menuOptions === undefined ? " This item's options can't be changed until the page loads them. Reload to try again." : ""}</p>}

    {loading && menuOptions === undefined ? <div className="flex justify-center py-4"><LoaderCircle className="h-5 w-5 animate-spin text-orange-500" /></div> : <>
      {options.length === 0 && <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">No options. Customers order this item as it is.</p>}
      <ol className="space-y-2">
        {options.map((option, index) => <li key={option.id} className="rounded-xl border border-gray-200 p-3">
          <div className="flex items-start gap-2">
            <button type="button" disabled={locked} onClick={() => setOpen({option, isNew: false})} className="min-w-0 flex-1 rounded-lg text-left hover:bg-gray-50 disabled:hover:bg-transparent" aria-label={`Change ${option.name} on this item`}>
              <span className="flex flex-wrap items-center gap-2"><span className="font-semibold text-gray-800">{option.name}</span><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${option.minSelections > 0 ? "bg-orange-50 text-orange-700" : "bg-slate-100 text-slate-600"}`}>{optionGroupRule(option)}</span></span>
              <span className="mt-1 block text-xs leading-5 text-gray-500">{choiceSummary(option)}</span>
            </button>
            <div className="flex shrink-0 items-center">
              <button type="button" disabled={locked || index === 0} onClick={() => move(index, -1)} className="rounded p-1.5 text-gray-400 hover:bg-gray-100 disabled:opacity-30" aria-label={`Move ${option.name} up`}><ArrowUp className="h-4 w-4" /></button>
              <button type="button" disabled={locked || index === options.length - 1} onClick={() => move(index, 1)} className="rounded p-1.5 text-gray-400 hover:bg-gray-100 disabled:opacity-30" aria-label={`Move ${option.name} down`}><ArrowDown className="h-4 w-4" /></button>
              <button type="button" disabled={locked} onClick={() => onMenuOptionsChange(options.filter((item) => item.id !== option.id))} className="rounded p-1.5 text-red-400 hover:bg-red-50" aria-label={`Remove ${option.name} from this item`}><X className="h-4 w-4" /></button>
            </div>
          </div>
        </li>)}
      </ol>

      {picking ? <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
        <div className="mb-2 flex items-center justify-between"><p className="text-sm font-semibold text-gray-800">Add an option group</p><button type="button" onClick={() => setPicking(false)} className="rounded p-1 text-gray-500 hover:bg-white" aria-label="Close"><X className="h-4 w-4" /></button></div>
        {loading ? <div className="flex justify-center py-3"><LoaderCircle className="h-5 w-5 animate-spin text-gray-400" /></div>
          : available.length > 0 ? <ul className="max-h-64 space-y-1.5 overflow-y-auto">
            {available.map((group) => <li key={group.id}><button type="button" onClick={() => startAdding(group)} className="w-full rounded-lg bg-white p-2.5 text-left ring-1 ring-gray-100 hover:ring-gray-300">
              <span className="block text-sm font-semibold text-gray-800">{group.name}</span>
              <span className="mt-0.5 block truncate text-xs text-gray-500">{group.choices.map((choice) => choice.name).join(" · ")}</span>
            </button></li>)}
          </ul> : <p className="text-sm text-gray-500">{groups.length === 0 ? "You have no saved option groups yet." : "Every saved group is already on this item."}</p>}
        <button type="button" onClick={() => setCreating(true)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:bg-gray-100"><Plus className="h-4 w-4" />Create a new group</button>
      </div> : <button type="button" disabled={locked || full} onClick={() => setPicking(true)} className="inline-flex items-center gap-2 rounded-xl border border-dashed border-orange-300 px-4 py-2.5 text-sm font-semibold text-orange-700 hover:bg-orange-50 disabled:opacity-50"><ListPlus className="h-4 w-4" />{full ? `Up to ${MENU_OPTION_LIMITS.groupsPerItem} groups per item` : "Add option group"}</button>}
    </>}

    <label className="flex cursor-pointer items-start gap-3 border-t border-gray-100 pt-4 text-sm text-gray-700">
      <input type="checkbox" checked={allowSpecialInstructions} disabled={disabled} onChange={(event) => onAllowSpecialInstructionsChange(event.target.checked)} className="mt-0.5 h-4 w-4 accent-orange-600" />
      <span><b className="block text-gray-800">Allow special instructions</b><span className="text-xs text-gray-500">Customers can add a short note, like &quot;no onions&quot; (up to {MENU_OPTION_LIMITS.specialInstructionsLength} characters).</span></span>
    </label>

    {open && <ItemOptionDialog
      key={`${open.option.id}-${open.isNew}`}
      option={open.option}
      template={byId.get(open.option.id)}
      isNew={open.isNew}
      onSave={saveOption}
      onClose={() => setOpen(null)}
    />}
    {creating && <OptionGroupEditor
      group={null}
      onSaved={(group) => {
        setGroups((current) => [...current, group].sort((first, second) => first.name.localeCompare(second.name)));
        setCreating(false);
        if (!full) startAdding(group);
      }}
      onClose={() => setCreating(false)}
    />}
  </div>;
}
