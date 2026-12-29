"use client";

import {useState} from "react";
import Image from "next/image";
import {SearchBox} from "@/components/admin/catalog/CatalogParts";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import type {StoreWording} from "@/config/storeWording";
import {STORE_SALE_LIMITS, type StoreSaleProduct} from "@/types/storeSale";
import {formatMoney} from "@/utils/formatMoney";
import {formatProductName} from "@/utils/productDisplay";
import {salePrice, type SaleOffer} from "@/utils/storeSales";

const ROWS = 60;

interface SaleProductsProps {
  products: StoreSaleProduct[];
  categories: Array<{id: string; name: string}>;
  /** This sale's own id, or null for a new one. */
  saleId: string | null;
  /** The names of the store's sales, by id. */
  saleNames: Map<string, string>;
  chosen: string[];
  offer: SaleOffer;
  value: string;
  wording: StoreWording;
  error?: string;
  onChange: (ids: string[]) => void;
}

const linkButton = `min-h-11 rounded-lg px-1 text-sm font-semibold text-orange-700 hover:text-orange-800 sm:min-h-0 ${focusRing}`;

/** The products of a sale, one by one or a whole category at once. */
export function SaleProducts({products, categories, saleId, saleNames, chosen, offer, value, wording, error, onChange}: SaleProductsProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [rows, setRows] = useState(ROWS);
  const [onlyChosen, setOnlyChosen] = useState(false);
  const picked = new Set(chosen);
  const otherSale = (product: StoreSaleProduct) => product.saleId && product.saleId !== saleId ? saleNames.get(product.saleId) ?? "another sale" : null;
  const words = search.trim().toLowerCase();
  const found = products.filter((product) =>
    (!category || product.category === category)
    && (!onlyChosen || picked.has(product.id))
    && product.name.toLowerCase().includes(words));
  const free = found.filter((product) => !otherSale(product));
  const allPicked = free.length > 0 && free.every(({id}) => picked.has(id));
  const sold = categories.filter(({id}) => products.some((product) => product.category === id)).sort((first, second) => first.name.localeCompare(second.name));

  const toggle = (id: string, on: boolean) => onChange(on ? [...chosen, id] : chosen.filter((other) => other !== id));
  const toggleAll = () => {
    const ids = new Set(free.map(({id}) => id));
    onChange(allPicked ? chosen.filter((id) => !ids.has(id)) : [...new Set([...chosen, ...ids])]);
  };

  return (
    <fieldset id="sale-products" tabIndex={-1} aria-describedby="sale-products-note" className="min-w-0 space-y-3 outline-none">
      <legend className="sr-only">Which {wording.items}</legend>
      {/* Enter would save the whole form. */}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]" onKeyDown={(event) => { if (event.key === "Enter" && event.target instanceof HTMLInputElement && event.target.type === "search") event.preventDefault(); }}>
        <SearchBox label={`Search ${wording.items}`} placeholder={`Search your ${wording.items}`} value={search} onChange={(next) => { setSearch(next); setRows(ROWS); }} />
        <select aria-label="Category" value={category} onChange={(event) => { setCategory(event.target.value); setRows(ROWS); }} className={inputClass}>
          <option value="">Every category</option>
          {sold.map(({id, name}) => <option key={id} value={id}>{name}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p id="sale-products-note" role={error ? "alert" : "status"} className={`text-sm ${error ? "font-medium text-red-700" : "text-slate-600"}`}>
          {error ?? (chosen.length ? `${chosen.length} chosen` : `Choose the ${wording.items} for this sale. Up to ${STORE_SALE_LIMITS.products}.`)}
        </p>
        <span className="flex gap-4">
          {(chosen.length > 0 || onlyChosen) && <button type="button" aria-pressed={onlyChosen} onClick={() => setOnlyChosen(!onlyChosen)} className={linkButton}>{onlyChosen ? "Show all" : "Show chosen"}</button>}
          {free.length > 0 && <button type="button" onClick={toggleAll} className={linkButton}>{allPicked ? `Take out these ${free.length}` : `Choose all ${free.length}${category && !words ? ` in ${sold.find(({id}) => id === category)?.name}` : ""}`}</button>}
        </span>
      </div>
      {found.length > 0 ? (
        <ul className={`max-h-[30rem] divide-y divide-slate-100 overflow-y-auto rounded-xl border ${error ? "border-red-400" : "border-slate-200"}`}>
          {found.slice(0, rows).map((product) => {
            const other = otherSale(product);
            const next = salePrice(product.price, offer, value);
            return (
              <li key={product.id}>
                <label className={`flex items-center gap-3 px-3.5 py-2.5 transition-colors has-[:checked]:bg-orange-50 ${other ? "opacity-60" : "cursor-pointer hover:bg-slate-50"}`}>
                  <input type="checkbox" checked={picked.has(product.id)} disabled={Boolean(other)} onChange={(event) => toggle(product.id, event.target.checked)} className={`h-5 w-5 shrink-0 rounded accent-orange-600 ${focusRing}`} />
                  <span aria-hidden="true" className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-white">
                    {product.imageUrl && <Image src={product.imageUrl} alt="" fill sizes="44px" className="object-contain p-0.5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900">{formatProductName(product.name)}</span>
                    {other && <span className="block truncate text-xs text-slate-600">Already in “{other}”</span>}
                  </span>
                  <span className="shrink-0 text-right text-sm tabular-nums">
                    {picked.has(product.id) && next < product.price
                      ? <><span className="block font-semibold text-red-700">{formatMoney(next)}</span><span className="block text-xs text-slate-500 line-through">{formatMoney(product.price)}</span></>
                      : <span className="text-slate-700">{formatMoney(product.price)}</span>}
                  </span>
                </label>
              </li>
            );
          })}
          {found.length > rows && <li className="p-2 text-center"><button type="button" onClick={() => setRows(rows + ROWS)} className={linkButton}>Show more</button></li>}
        </ul>
      ) : <p className="rounded-xl border border-slate-200 px-4 py-8 text-center text-sm text-slate-600">{products.length ? "Nothing matches." : `You have no ${wording.items} yet.`}</p>}
    </fieldset>
  );
}
