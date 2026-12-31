"use client";

/*
|--------------------------------------------------------------------------
| Option Groups Page
|--------------------------------------------------------------------------
|
| Restaurants manage saved option groups here: a group is a starting list
| of choice names. Each menu item keeps its own choices, prices, and rule,
| so editing or deleting a group never changes items that already use it.
|
*/

import {useEffect, useState} from "react";
import Link from "next/link";
import {ArrowLeft, ListChecks, LoaderCircle, Pencil, Plus, Trash2} from "lucide-react";
import {PagedList} from "@/components/store/PagedList";
import {useStoreWorkspace} from "@/context/StoreWorkspaceContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useStoreWording} from "@/hooks/useStoreWording";
import {storeOptionGroupService} from "@/services/store/storeOptionGroupService";
import type {OptionGroup} from "@/types/optionGroup";
import {optionGroupRule} from "@/types/optionGroup";
import {OptionGroupEditor} from "@/components/store/products/options/OptionGroupEditor";

export default function OptionGroupsPage() {
  const wording = useStoreWording();
  const {entry} = useStoreWorkspace();
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const readOnly = entry?.access.role === "staff" && entry.access.permissions.products !== "write";
  const [groups, setGroups] = useState<OptionGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [editing, setEditing] = useState<OptionGroup | null | undefined>(undefined);
  const isRestaurant = wording.kind === "restaurant";

  useEffect(() => {
    if (!isRestaurant) return;
    let active = true;
    queueMicrotask(() => {
      const last = storeOptionGroupService.last();
      if (!active || !last) return;
      setGroups(last);
      setLoading(false);
    });
    storeOptionGroupService.list()
      .then((result) => {if (active) setGroups(result);})
      .catch((reason) => {if (active) setError(reason instanceof Error ? reason.message : "Option groups could not be loaded.");})
      .finally(() => {if (active) setLoading(false);});
    return () => {active = false;};
  }, [isRestaurant]);

  const remove = async (group: OptionGroup) => {
    const count = group.usedByCount ?? 0;
    const confirmed = await confirm({
      title: `Delete "${group.name}"?`,
      message: count > 0
        ? `Menu items that use it keep their own choices and prices (${(group.usedBy ?? []).join(", ")}${count > (group.usedBy?.length ?? 0) ? ", and more" : ""}). You just won't be able to add it to new items. This cannot be undone.`
        : "No menu items use it. This cannot be undone.",
      confirmLabel: "Delete group",
      cancelLabel: "Keep group",
      destructive: true,
    });
    if (!confirmed) return;
    setBusy(group.id); setError("");
    try {
      const result = await storeOptionGroupService.remove(group.id);
      setGroups((current) => current.filter((item) => item.id !== group.id));
      showSuccess(result.itemsUpdated > 0 ? `Group deleted. ${result.itemsUpdated} older menu item${result.itemsUpdated === 1 ? " that still read it was" : "s that still read it were"} updated.` : "Group deleted.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The group could not be deleted.");
    } finally {
      setBusy("");
    }
  };

  const saved = (group: OptionGroup) => {
    setGroups((current) => (current.some((item) => item.id === group.id)
      ? current.map((item) => item.id === group.id ? group : item)
      : [...current, {...group, usedByCount: 0, usedBy: []}]).sort((first, second) => first.name.localeCompare(second.name)));
    setEditing(undefined);
    showSuccess("Option group saved.");
  };

  if (!isRestaurant) {
    return <div className="rounded-2xl border border-gray-100 bg-white p-10 text-center text-gray-500">Option groups are available for restaurants.</div>;
  }

  return <div className="space-y-6">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <Link href="/products" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-orange-600"><ArrowLeft className="h-4 w-4" />Back to {wording.catalog.toLowerCase()}</Link>
        <h1 className="text-2xl font-bold text-gray-800">Option groups</h1>
        <p className="text-sm text-gray-500">Lists of proteins, sides, and extras to add to menu items. Each item picks its own choices and sets its own prices.</p>
      </div>
      {!readOnly && <button type="button" onClick={() => setEditing(null)} className="inline-flex items-center gap-2 self-start rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:shadow-lg sm:self-auto"><Plus className="h-4 w-4" />New option group</button>}
    </div>

    {readOnly && <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm font-semibold text-blue-800">Read-only access. Contact the {wording.business} owner to change option groups.</div>}
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

    {loading ? <div className="flex justify-center rounded-2xl bg-white p-12"><LoaderCircle className="h-7 w-7 animate-spin text-orange-500" /></div>
      : groups.length === 0 ? <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center">
        <ListChecks className="mx-auto mb-4 h-14 w-14 text-gray-300" />
        <p className="text-lg font-medium text-gray-600">No option groups yet</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-gray-400">Create groups like &quot;Choose your protein&quot; or &quot;Choose 2 sides&quot;, then attach them to menu items.</p>
        {!readOnly && <button type="button" onClick={() => setEditing(null)} className="mt-4 rounded-xl bg-orange-500 px-6 py-3 font-semibold text-white hover:bg-orange-600">Create your first group</button>}
      </div>
      : <PagedList label="Option group pages" items={groups}>{(pageGroups) => <div className="grid gap-4 lg:grid-cols-2">
        {pageGroups.map((group) => <section key={group.id} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-bold text-gray-800">{group.name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                <span className={`rounded-full px-2 py-0.5 font-semibold ${group.minSelections > 0 ? "bg-orange-50 text-orange-700" : "bg-green-50 text-green-700"}`}>{optionGroupRule(group)}</span>
                <span className="text-gray-500">{group.usedByCount ? `Used by ${group.usedByCount} item${group.usedByCount === 1 ? "" : "s"}` : "Not used by any item"}</span>
              </div>
            </div>
            {!readOnly && <div className="flex shrink-0 gap-1">
              <button type="button" onClick={() => setEditing(group)} disabled={Boolean(busy)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100" aria-label={`Edit ${group.name}`}><Pencil className="h-4 w-4" /></button>
              <button type="button" onClick={() => void remove(group)} disabled={Boolean(busy)} className="rounded-lg p-2 text-red-500 hover:bg-red-50" aria-label={`Delete ${group.name}`}><Trash2 className="h-4 w-4" /></button>
            </div>}
          </div>
          <ul className="mt-4 divide-y divide-gray-100">
            {group.choices.map((choice) => <li key={choice.id ?? choice.name} className="py-2 text-sm text-gray-800">{choice.name}</li>)}
          </ul>
        </section>)}
      </div>}</PagedList>}

    {editing !== undefined && <OptionGroupEditor group={editing} onSaved={saved} onClose={() => setEditing(undefined)} />}
  </div>;
}
