"use client";

/*
  The Options section of a restaurant menu item: attach saved option groups
  in the order customers will see them, create a new group on the spot,
  and choose whether customers may add special instructions.

  A group is the shared list of choices and prices. Each item decides which
  of those choices it offers and whether the group is required for it, so
  egusi soup can offer goat, beef, and lamb while potatoes offer fish and
  chicken from the same "Choose your protein" group.
*/

import {useEffect, useState} from "react";
import Link from "next/link";
import {ArrowDown, ArrowUp, ListPlus, LoaderCircle, Pencil, Plus, Trash2, X} from "lucide-react";
import {MENU_OPTION_LIMITS} from "@/config/storeKinds";
import {storeOptionGroupService} from "@/services/store/storeOptionGroupService";
import {
  applyItemOptionSetting,
  defaultItemOptionSetting,
  optionGroupRule,
  type ItemOptionSetting,
  type ItemOptionSettings,
  type OptionChoice,
  type OptionGroup,
} from "@/types/optionGroup";
import {OptionGroupEditor} from "./OptionGroupEditor";

interface MenuItemOptionsFieldProps {
  groupIds: string[];
  onGroupIdsChange: (ids: string[]) => void;
  settings: ItemOptionSettings;
  onSettingsChange: (settings: ItemOptionSettings) => void;
  allowSpecialInstructions: boolean;
  onAllowSpecialInstructionsChange: (allowed: boolean) => void;
  disabled?: boolean;
}

export function choiceSummary(group: OptionGroup): string {
  return group.choices.map((choice) => `${choice.name}${choice.price > 0 ? ` +$${choice.price.toFixed(2)}` : ""}${choice.available ? "" : " (sold out)"}`).join(" · ");
}

/* Keeps a setting valid for the group: known choices in group order, limits in range. */
function cleanSetting(group: OptionGroup, setting: ItemOptionSetting): ItemOptionSetting {
  const choiceIds = group.choices.flatMap((choice) => choice.id && setting.choiceIds.includes(choice.id) ? [choice.id] : []);
  const maxSelections = Math.min(Math.max(1, setting.maxSelections), Math.max(1, choiceIds.length));
  const minSelections = Math.min(Math.max(0, setting.minSelections), maxSelections);
  const prices = Object.fromEntries(Object.entries(setting.prices ?? {}).filter(([choiceId]) => choiceIds.includes(choiceId)));
  return Object.keys(prices).length > 0 ? {choiceIds, minSelections, maxSelections, prices} : {choiceIds, minSelections, maxSelections};
}

const priceText = (price: number) => price > 0 ? price.toFixed(2) : "";

/* Popup where the store picks this item's choices, their prices, and the rule for one group. */
interface NewChoiceRow {
  key: string;
  name: string;
  priceInput: string;
}

let newChoiceCounter = 0;
const newChoiceRow = (): NewChoiceRow => ({key: `new-${newChoiceCounter++}`, name: "", priceInput: ""});

function ItemGroupSettingsDialog({group, setting, onSave, onClose}: {
  group: OptionGroup;
  setting: ItemOptionSetting;
  /* updatedGroup is set when new choices were added to the group. */
  onSave: (setting: ItemOptionSetting, updatedGroup?: OptionGroup) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(setting);
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>(() => Object.fromEntries(group.choices.flatMap((choice) => choice.id ? [[choice.id, priceText(setting.prices?.[choice.id] ?? choice.price)]] : [])));
  const [newRows, setNewRows] = useState<NewChoiceRow[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const filledNew = newRows.filter((row) => row.name.trim());
  const offered = draft.choiceIds.length + filledNew.length;
  const maxSelections = Math.min(Math.max(1, draft.maxSelections), Math.max(1, offered));
  const minSelections = Math.min(Math.max(0, draft.minSelections), maxSelections);
  const required = minSelections > 0;
  const counts = Array.from({length: Math.max(1, offered)}, (_, index) => index + 1);
  const roomForMore = group.choices.length + newRows.length < MENU_OPTION_LIMITS.choicesPerGroup;

  const close = () => {if (!saving) onClose();};

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {if (event.key === "Escape" && !saving) onClose();};
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  const toggleChoice = (choiceId: string, checked: boolean) => {
    setError("");
    const choiceIds = checked ? [...draft.choiceIds, choiceId] : draft.choiceIds.filter((id) => id !== choiceId);
    setDraft({...draft, choiceIds});
  };

  const updateNew = (key: string, change: Partial<NewChoiceRow>) => {
    setError("");
    setNewRows((current) => current.map((row) => row.key === key ? {...row, ...change} : row));
  };

  const readPrice = (text: string): number | null => {
    const price = text.trim() === "" ? 0 : Number(text);
    if (!Number.isFinite(price) || price < 0 || price > MENU_OPTION_LIMITS.maxChoicePrice) return null;
    return Math.round(price * 100) / 100;
  };

  /* Only prices that differ from the group's are kept on this item. */
  const save = async () => {
    setError("");
    const priceError = `Extra prices must be between $0 and $${MENU_OPTION_LIMITS.maxChoicePrice}.`;
    const prices: Record<string, number> = {};
    for (const choice of group.choices) {
      if (!choice.id || !draft.choiceIds.includes(choice.id)) continue;
      const price = readPrice(priceInputs[choice.id] ?? "");
      if (price === null) {setError(priceError); return;}
      if (price !== choice.price) prices[choice.id] = price;
    }
    if (draft.choiceIds.length + filledNew.length === 0) {setError("Tick at least one choice, or remove the group from this item."); return;}

    let finalGroup = group;
    let choiceIds = draft.choiceIds;
    if (filledNew.length > 0) {
      const names = [...group.choices.map((choice) => choice.name), ...filledNew.map((row) => row.name)].map((name) => name.trim().toLowerCase());
      if (new Set(names).size !== names.length) {setError("Two choices have the same name."); return;}
      const added: OptionChoice[] = [];
      for (const row of filledNew) {
        const price = readPrice(row.priceInput);
        if (price === null) {setError(priceError); return;}
        added.push({name: row.name.trim(), price, available: true});
      }
      setSaving(true);
      try {
        const saved = await storeOptionGroupService.save({
          id: group.id,
          name: group.name,
          minSelections: group.minSelections,
          maxSelections: group.maxSelections,
          choices: [...group.choices, ...added],
        });
        finalGroup = {...saved, usedByCount: group.usedByCount, usedBy: group.usedBy};
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "The new choice could not be added.");
        setSaving(false);
        return;
      }
      setSaving(false);
      const addedNames = new Set(added.map((choice) => choice.name.toLowerCase()));
      const newIds = finalGroup.choices.flatMap((choice) => choice.id && addedNames.has(choice.name.toLowerCase()) ? [choice.id] : []);
      choiceIds = [...choiceIds, ...newIds];
    }
    const next = cleanSetting(finalGroup, {choiceIds, minSelections, maxSelections, ...(Object.keys(prices).length > 0 ? {prices} : {})});
    onSave(next, finalGroup === group ? undefined : finalGroup);
  };

  return <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/45 sm:items-center sm:p-4" onClick={close}>
    <div role="dialog" aria-modal="true" aria-labelledby="item-group-title" onClick={(event) => event.stopPropagation()} className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl">
      <button type="button" onClick={close} disabled={saving} className="absolute right-4 top-4 rounded-full p-2 text-gray-500 hover:bg-gray-100" aria-label="Close"><X className="h-5 w-5" /></button>
      <h2 id="item-group-title" className="pr-10 text-lg font-bold text-gray-900">{group.name}</h2>
      <p className="mt-1 text-sm text-gray-500">Ticked choices show to customers on this item; unticked ones don&apos;t. Prices here are for this item only. Leave a price empty for no extra charge.</p>
      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

      <ul className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200">
        {group.choices.map((choice) => {
          if (!choice.id) return null;
          const choiceId = choice.id;
          const checked = draft.choiceIds.includes(choiceId);
          const lastOne = checked && offered === 1;
          return <li key={choiceId} className="flex items-center gap-2 px-3 py-2 text-sm">
            <label className={`flex min-w-0 flex-1 items-center gap-3 py-0.5 ${lastOne ? "cursor-not-allowed" : "cursor-pointer"}`} title={lastOne ? "Keep at least one choice, or remove the group from this item" : undefined}>
              <input type="checkbox" checked={checked} disabled={lastOne || saving} onChange={(event) => toggleChoice(choiceId, event.target.checked)} className="h-4 w-4 shrink-0 accent-green-600" />
              <span className={`min-w-0 flex-1 truncate ${checked ? "text-gray-800" : "text-gray-400"}`}>{choice.name}</span>
            </label>
            {checked ? <div className="relative w-24 shrink-0">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-gray-400">+$</span>
              <input aria-label={`${choice.name} extra price on this item`} type="number" min="0" max={MENU_OPTION_LIMITS.maxChoicePrice} step="0.01" inputMode="decimal" value={priceInputs[choiceId] ?? ""} disabled={saving} onChange={(event) => {setError(""); setPriceInputs((current) => ({...current, [choiceId]: event.target.value}));}} placeholder="0.00" className="w-full rounded-lg border border-gray-200 bg-white py-1.5 pl-8 pr-2 text-sm" />
            </div> : <span className="w-24 shrink-0 text-right text-xs text-gray-400">Not offered</span>}
          </li>;
        })}
        {newRows.map((row, index) => <li key={row.key} className="flex items-center gap-2 px-3 py-2 text-sm">
          <input aria-label={`New choice ${index + 1} name`} value={row.name} disabled={saving} onChange={(event) => updateNew(row.key, {name: event.target.value})} maxLength={MENU_OPTION_LIMITS.nameLength} placeholder="e.g., Chicken" className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm" />
          <div className="relative w-24 shrink-0">
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-gray-400">+$</span>
            <input aria-label={`New choice ${index + 1} extra price`} type="number" min="0" max={MENU_OPTION_LIMITS.maxChoicePrice} step="0.01" inputMode="decimal" value={row.priceInput} disabled={saving} onChange={(event) => updateNew(row.key, {priceInput: event.target.value})} placeholder="0.00" className="w-full rounded-lg border border-gray-200 bg-white py-1.5 pl-8 pr-2 text-sm" />
          </div>
          <button type="button" disabled={saving} onClick={() => setNewRows((current) => current.filter((item) => item.key !== row.key))} className="shrink-0 rounded p-1 text-red-400 hover:bg-red-50" aria-label="Remove new choice"><Trash2 className="h-4 w-4" /></button>
        </li>)}
      </ul>
      {roomForMore && <button type="button" disabled={saving} onClick={() => setNewRows((current) => [...current, newChoiceRow()])} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"><Plus className="h-4 w-4" />Add choice</button>}
      {newRows.length > 0 && <p className="mt-1 text-xs text-gray-500">New choices join this group&apos;s list and are ticked on this item. Other items show them as not offered until you tick them there.</p>}

      <div className="mt-4 rounded-xl border border-gray-200 p-3">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="text-sm font-semibold text-gray-800">Customers must choose</span>
          <input type="checkbox" checked={required} disabled={saving} onChange={(event) => setDraft({...draft, minSelections: event.target.checked ? 1 : 0})} className="h-5 w-5 accent-green-600" />
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-sm text-gray-700">
          {required && <><span>At least</span><select aria-label="At least" value={minSelections} disabled={saving} onChange={(event) => {const value = Number(event.target.value); setDraft({...draft, minSelections: value, maxSelections: Math.max(value, maxSelections)});}} className="rounded-lg border border-gray-200 bg-white px-2 py-1">{counts.map((count) => <option key={count} value={count}>{count}</option>)}</select><span>and</span></>}
          <span>{required ? "up to" : "Up to"}</span>
          <select aria-label="Up to" value={maxSelections} disabled={saving} onChange={(event) => {const value = Number(event.target.value); setDraft({...draft, maxSelections: value, minSelections: Math.min(minSelections, value)});}} className="rounded-lg border border-gray-200 bg-white px-2 py-1">{counts.map((count) => <option key={count} value={count}>{count}</option>)}</select>
        </div>
        <p className="mt-2 text-xs text-gray-500">{optionGroupRule({minSelections, maxSelections})}</p>
      </div>

      <div className="mt-5 flex gap-3">
        <button type="button" onClick={close} disabled={saving} className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">Cancel</button>
        <button type="button" onClick={() => void save()} disabled={saving} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60">{saving && <LoaderCircle className="h-4 w-4 animate-spin" />}Save</button>
      </div>
    </div>
  </div>;
}

export function MenuItemOptionsField({groupIds, onGroupIdsChange, settings, onSettingsChange, allowSpecialInstructions, onAllowSpecialInstructionsChange, disabled = false}: MenuItemOptionsFieldProps) {
  const [groups, setGroups] = useState<OptionGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState<OptionGroup | null | undefined>(undefined);
  const [choosing, setChoosing] = useState<OptionGroup | null>(null);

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

  /* This item's setting for a group; items saved before settings use the whole group. */
  const settingFor = (group: OptionGroup): ItemOptionSetting => {
    const saved = settings[group.id];
    const cleaned = saved ? cleanSetting(group, saved) : defaultItemOptionSetting(group);
    /* Every choice the item offered was removed from the group: start over with all of them. */
    return cleaned.choiceIds.length > 0 ? cleaned : defaultItemOptionSetting(group);
  };

  const attach = (group: OptionGroup) => {
    onGroupIdsChange([...groupIds, group.id]);
    onSettingsChange({...settings, [group.id]: defaultItemOptionSetting(group)});
    /* Ask right away which of the group's choices this item offers. */
    setChoosing(group);
  };

  const detach = (groupId: string) => {
    onGroupIdsChange(groupIds.filter((id) => id !== groupId));
    const next = {...settings};
    delete next[groupId];
    onSettingsChange(next);
  };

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
    if (!groupIds.includes(group.id) && !full) attach(group);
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
        {attached.map((group, index) => {
          const setting = settingFor(group);
          const shown = applyItemOptionSetting(group, setting) ?? group;
          return <li key={group.id} className="rounded-xl border border-gray-200 p-3">
            <div className="flex items-start gap-2">
              <button type="button" disabled={disabled} onClick={() => setChoosing(group)} className="min-w-0 flex-1 rounded-lg text-left hover:bg-gray-50 disabled:hover:bg-transparent" aria-label={`Choose ${group.name} choices for this item`}>
                <span className="flex flex-wrap items-center gap-2"><span className="font-semibold text-gray-800">{group.name}</span><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${shown.minSelections > 0 ? "bg-orange-50 text-orange-700" : "bg-green-50 text-green-700"}`}>{optionGroupRule(shown)}</span></span>
                <span className="mt-1 block text-xs leading-5 text-gray-500">{choiceSummary(shown)}</span>
              </button>
              <div className="flex shrink-0 items-center">
                <button type="button" disabled={disabled || index === 0} onClick={() => move(index, -1)} className="rounded p-1.5 text-gray-400 hover:bg-gray-100 disabled:opacity-30" aria-label={`Move ${group.name} up`}><ArrowUp className="h-4 w-4" /></button>
                <button type="button" disabled={disabled || index === attached.length - 1} onClick={() => move(index, 1)} className="rounded p-1.5 text-gray-400 hover:bg-gray-100 disabled:opacity-30" aria-label={`Move ${group.name} down`}><ArrowDown className="h-4 w-4" /></button>
                <button type="button" disabled={disabled} onClick={() => setEditing(group)} className="rounded p-1.5 text-gray-500 hover:bg-gray-100" aria-label={`Edit the ${group.name} group for every item`} title="Edit names and prices (all items)"><Pencil className="h-4 w-4" /></button>
                <button type="button" disabled={disabled} onClick={() => detach(group.id)} className="rounded p-1.5 text-red-400 hover:bg-red-50" aria-label={`Remove ${group.name} from this item`}><X className="h-4 w-4" /></button>
              </div>
            </div>
          </li>;
        })}
      </ol>

      {picking ? <div className="rounded-xl border border-orange-200 bg-orange-50/40 p-3">
        <div className="mb-2 flex items-center justify-between"><p className="text-sm font-semibold text-gray-800">Add an option group</p><button type="button" onClick={() => setPicking(false)} className="rounded p-1 text-gray-500 hover:bg-white" aria-label="Close"><X className="h-4 w-4" /></button></div>
        {available.length > 0 ? <ul className="max-h-64 space-y-1.5 overflow-y-auto">
          {available.map((group) => <li key={group.id}><button type="button" onClick={() => {attach(group); setPicking(false);}} className="w-full rounded-lg bg-white p-2.5 text-left ring-1 ring-gray-100 hover:ring-orange-300">
            <span className="flex flex-wrap items-center gap-2"><b className="text-sm text-gray-800">{group.name}</b><span className="text-xs text-gray-500">{group.choices.length} choice{group.choices.length === 1 ? "" : "s"}</span></span>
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

    {choosing && <ItemGroupSettingsDialog
      group={choosing}
      setting={settingFor(choosing)}
      onSave={(next, updatedGroup) => {
        if (updatedGroup) setGroups((current) => current.map((item) => item.id === updatedGroup.id ? updatedGroup : item));
        onSettingsChange({...settings, [choosing.id]: next});
        setChoosing(null);
      }}
      onClose={() => setChoosing(null)}
    />}
    {editing !== undefined && <OptionGroupEditor group={editing} onSaved={saved} onClose={() => setEditing(undefined)} />}
  </div>;
}
