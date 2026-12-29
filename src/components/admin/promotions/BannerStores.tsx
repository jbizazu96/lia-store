"use client";

import {useState} from "react";
import Image from "next/image";
import {SearchBox} from "@/components/admin/catalog/CatalogParts";
import {focusRing} from "@/components/store/StoreFormFields";
import type {AdminTopCardStore} from "@/types/adminWorkspace";

/* With more than this, a search box helps. */
const FEW_STORES = 8;

interface BannerStoresProps {
  /** Null while they load. */
  stores: AdminTopCardStore[] | null;
  failed: boolean;
  chosen: string[];
  error?: string;
  onChange: (ids: string[]) => void;
}

/** The stores a promotion is about, when it is more than one. */
export function BannerStores({stores, failed, chosen, error, onChange}: BannerStoresProps) {
  const [search, setSearch] = useState("");
  const words = search.trim().toLowerCase();
  const found = (stores ?? []).filter(({name, city}) => `${name} ${city}`.toLowerCase().includes(words));
  /* Chosen before, but customers can't see them now. */
  const gone = stores ? chosen.filter((id) => !stores.some((store) => store.id === id)) : [];
  const toggle = (id: string, on: boolean) => onChange(on ? [...chosen, id] : chosen.filter((other) => other !== id));

  return (
    <fieldset id="banner-stores" tabIndex={-1} aria-describedby="banner-stores-note" className="min-w-0 space-y-3 outline-none">
      <legend className="mb-1.5 text-sm font-medium text-slate-700">Which stores</legend>
      {stores && stores.length > FEW_STORES && (
        /* Enter would save the whole form. */
        <div onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}>
          <SearchBox label="Search stores" placeholder="Search by store or city" value={search} onChange={setSearch} />
        </div>
      )}
      {found.length > 0 && (
        <ul className={`max-h-96 divide-y divide-slate-100 overflow-y-auto rounded-xl border ${error ? "border-red-400" : "border-slate-200"}`}>
          {found.map((store) => (
            <li key={store.id}>
              <label className="flex cursor-pointer items-center gap-3 px-3.5 py-3 transition-colors hover:bg-slate-50 has-[:checked]:bg-orange-50">
                <input type="checkbox" checked={chosen.includes(store.id)} onChange={(event) => toggle(store.id, event.target.checked)} className={`h-5 w-5 shrink-0 rounded accent-orange-600 ${focusRing}`} />
                <span aria-hidden="true" className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-orange-100 font-semibold text-orange-700">
                  {store.logoUrl ? <Image src={store.logoUrl} alt="" fill sizes="40px" className="object-cover" /> : store.name.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900">{store.name}</span>
                  {store.city && <span className="block truncate text-sm text-slate-500">{store.city}</span>}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {stores && !found.length && <p className="text-sm text-slate-600">{stores.length ? "No store matches your search." : "No stores are open to customers yet."}</p>}
      {gone.length > 0 && (
        <p className="text-sm text-slate-600">
          {gone.length === 1 ? "1 chosen store is" : `${gone.length} chosen stores are`} not on LIA now, so customers won’t see {gone.length === 1 ? "it" : "them"}.{" "}
          <button type="button" onClick={() => onChange(chosen.filter((id) => !gone.includes(id)))} className={`rounded font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>Remove</button>
        </p>
      )}
      <p id="banner-stores-note" role={error || failed ? "alert" : "status"} className={`text-sm ${error || failed ? "font-medium text-red-700" : "text-slate-500"}`}>
        {error ?? (failed ? "The stores didn’t load." : !stores ? "Loading the stores…" : chosen.length ? `${chosen.length} chosen. The button opens a list of only these stores.` : "Choose two or more. The button opens a list of only these stores.")}
      </p>
    </fieldset>
  );
}
