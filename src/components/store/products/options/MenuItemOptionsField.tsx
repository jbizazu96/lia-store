"use client";

/*
  The Options section of a restaurant menu item: attach saved option groups
  in the order customers will see them, create a new group on the spot,
  and choose whether customers may add special instructions.
*/

import {useEffect, useState} from "react";
import Link from "next/link";
import {ArrowDown, ArrowUp, ListPlus, LoaderCircle, Pencil, Plus, X} from "lucide-react";
import {MENU_OPTION_LIMITS} from "@/config/storeKinds";
import {storeOptionGroupService} from "@/services/store/storeOptionGroupService";
import type {OptionGroup} from "@/types/optionGroup";
import {optionGroupRule} from "@/types/optionGroup";
import {OptionGroupEditor} from "./OptionGroupEditor";

interface MenuItemOptionsFieldProps {
  groupIds: string[];
  onGroupIdsChange: (ids: string[]) => void;
  allowSpecialInstructions: boolean;
  onAllowSpecialInstructionsChange: (allowed: boolean) => void;
  disabled?: boolean;
}

export function choiceSummary(group: OptionGroup): string {
  return group.choices.map((choice) => `${choice.name}${choice.price > 0 ? ` +$${choice.price.toFixed(2)}` : ""}${choice.available ? "" : " (sold out)"}`).join(" · ");
}

export function MenuItemOptionsField({groupIds, onGroupIdsChange, allowSpecialInstructions, onAllowSpecialInstructionsChange, disabled = false}: MenuItemOptionsFieldProps) {
  const [groups, setGroups] = useState<OptionGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState<OptionGroup | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    storeOptionGroupService.list()
      .then((result) => {if (active) setGroups(result);})
      .catch((reason) => {if (active) setError(reason instanceof Error ? reason.message : "Option groups could not be loaded.");})
      .finally(() => {if (active) setLoading(false);});
    return () => {active = false;};
  }, []);

  const byId = new Map(groups.map((group) => [group.id, group]));
  /* A group deleted elsewhere is hidden here and dropped by the server on save. */
  const attached = groupIds.map((id) => byId.get(id)).filter((group): group is OptionGroup => Boolean(group));
  const available = groups.filter((group) => !groupIds.includes(group.id));
  const full = groupIds.length >= MENU_OPTION_LIMITS.groupsPerItem;

  const move = (index: number, direction: -1 | 1) => {
    const next = [...groupIds];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onGroupIdsChange(next);
  };

  const saved = (group: OptionGroup) => {
    setGroups((current) => current.some((item) => item.id === group.id)
      ? current.map((item) => item.id === group.id ? group : item)
      : [...current, group].sort((first, second) => first.name.localeCompare(second.name)));
    if (!groupIds.includes(group.id) && !full) onGroupIdsChange([...groupIds, group.id]);
    setEditing(undefined);
    setPicking(false);
  };

  return <div className="space-y-4 rounded-2xl border border-gray-100 bg-white p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 className="font-bold text-gray-800">Options</h3>
        <p className="mt-1 text-sm text-gray-500">Proteins, sides, and extras customers choose for this item.</p>
      </div>
      <Link href="/store/products/options" className="text-sm font-semibold text-orange-600 hover:text-orange-700">Manage option groups</Link>
    </div>

    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

    {loading ? <div className="flex justify-center py-4"><LoaderCircle className="h-5 w-5 animate-spin text-orange-500" /></div> : <>
      {attached.length === 0 && <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">No options. Customers order this item as it is.</p>}
      <ol className="space-y-2">
        {attached.map((group, index) => <li key={group.id} className="rounded-xl border border-gray-200 p-3">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-gray-800">{group.name}</p><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${group.minSelections > 0 ? "bg-orange-50 text-orange-700" : "bg-green-50 text-green-700"}`}>{optionGroupRule(group)}</span></div>
              <p className="mt-1 text-xs leading-5 text-gray-500">{choiceSummary(group)}</p>
            </div>
            <div className="flex shrink-0 items-center">
              <button type="button" disabled={disabled || index === 0} onClick={() => move(index, -1)} className="rounded p-1.5 text-gray-400 hover:bg-gray-100 disabled:opacity-30" aria-label={`Move ${group.name} up`}><ArrowUp className="h-4 w-4" /></button>
              <button type="button" disabled={disabled || index === attached.length - 1} onClick={() => move(index, 1)} className="rounded p-1.5 text-gray-400 hover:bg-gray-100 disabled:opacity-30" aria-label={`Move ${group.name} down`}><ArrowDown className="h-4 w-4" /></button>
              <button type="button" disabled={disabled} onClick={() => setEditing(group)} className="rounded p-1.5 text-gray-500 hover:bg-gray-100" aria-label={`Edit ${group.name}`}><Pencil className="h-4 w-4" /></button>
              <button type="button" disabled={disabled} onClick={() => onGroupIdsChange(groupIds.filter((id) => id !== group.id))} className="rounded p-1.5 text-red-400 hover:bg-red-50" aria-label={`Remove ${group.name} from this item`}><X className="h-4 w-4" /></button>
            </div>
          </div>
        </li>)}
      </ol>

      {picking ? <div className="rounded-xl border border-orange-200 bg-orange-50/40 p-3">
        <div className="mb-2 flex items-center justify-between"><p className="text-sm font-semibold text-gray-800">Add an option group</p><button type="button" onClick={() => setPicking(false)} className="rounded p-1 text-gray-500 hover:bg-white" aria-label="Close"><X className="h-4 w-4" /></button></div>
        {available.length > 0 ? <ul className="max-h-64 space-y-1.5 overflow-y-auto">
          {available.map((group) => <li key={group.id}><button type="button" onClick={() => {onGroupIdsChange([...groupIds, group.id]); setPicking(false);}} className="w-full rounded-lg bg-white p-2.5 text-left ring-1 ring-gray-100 hover:ring-orange-300">
            <span className="flex flex-wrap items-center gap-2"><b className="text-sm text-gray-800">{group.name}</b><span className="text-xs text-gray-500">{optionGroupRule(group)}</span></span>
            <span className="mt-0.5 block truncate text-xs text-gray-500">{choiceSummary(group)}</span>
          </button></li>)}
        </ul> : <p className="text-sm text-gray-500">{groups.length === 0 ? "You have no saved option groups yet." : "Every saved group is already on this item."}</p>}
        <button type="button" onClick={() => setEditing(null)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-orange-700 ring-1 ring-orange-200 hover:bg-orange-50"><Plus className="h-4 w-4" />Create a new group</button>
      </div> : <button type="button" disabled={disabled || full} onClick={() => setPicking(true)} className="inline-flex items-center gap-2 rounded-xl border border-dashed border-orange-300 px-4 py-2.5 text-sm font-semibold text-orange-700 hover:bg-orange-50 disabled:opacity-50"><ListPlus className="h-4 w-4" />{full ? `Up to ${MENU_OPTION_LIMITS.groupsPerItem} groups per item` : "Add option group"}</button>}
    </>}

    <label className="flex cursor-pointer items-start gap-3 border-t border-gray-100 pt-4 text-sm text-gray-700">
      <input type="checkbox" checked={allowSpecialInstructions} disabled={disabled} onChange={(event) => onAllowSpecialInstructionsChange(event.target.checked)} className="mt-0.5 h-4 w-4 accent-orange-600" />
      <span><b className="block text-gray-800">Allow special instructions</b><span className="text-xs text-gray-500">Customers can add a short note, like &quot;no onions&quot; (up to {MENU_OPTION_LIMITS.specialInstructionsLength} characters).</span></span>
    </label>

    {editing !== undefined && <OptionGroupEditor group={editing} onSaved={saved} onClose={() => setEditing(undefined)} />}
  </div>;
}
