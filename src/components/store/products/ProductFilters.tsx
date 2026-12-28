"use client";

/*
  Search, category and sort controls for products.
*/

import {ChevronDown, Search} from "lucide-react";
import type {ReactNode} from "react";
import {categoryStoreKinds} from "@/config/storeKinds";
import {useProductCategories} from "@/hooks/useProductCategories";
import {useStoreWording} from "@/hooks/useStoreWording";
import type {ProductSort} from "@/hooks/useStoreProducts";

const controlClass = "h-11 w-full rounded-xl border border-slate-200 bg-white text-base text-slate-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 sm:text-sm";

function SelectField({label, value, onChange, disabled, title, children}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className="relative min-w-0 flex-1 sm:w-48 sm:flex-none" title={title}>
      <select aria-label={label} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} className={`${controlClass} appearance-none truncate pl-3.5 pr-9`}>
        {children}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

export function ProductSearchField({value, onChange, label}: {value: string; onChange: (value: string) => void; label: string}) {
  return (
    <div className="relative min-w-0 flex-1">
      <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input type="search" aria-label={label} placeholder={label} value={value} onChange={(event) => onChange(event.target.value)} className={`${controlClass} pl-10 pr-4`} />
    </div>
  );
}

export function ProductSortSelect({value, onChange, disabled = false}: {value: ProductSort; onChange: (value: ProductSort) => void; disabled?: boolean}) {
  const wording = useStoreWording();

  return (
    <SelectField
      label="Sort by"
      value={disabled ? "name" : value}
      disabled={disabled}
      title={disabled ? "Searches and status filters are always sorted by name" : undefined}
      onChange={(next) => onChange(next as ProductSort)}
    >
      <option value="name">Name A–Z</option>
      {wording.countsStock && <option value="stock_asc">{wording.stockLowFirst}</option>}
      {wording.countsStock && <option value="stock_desc">{wording.stockHighFirst}</option>}
      <option value="price_asc">Price: Low first</option>
      <option value="price_desc">Price: High first</option>
      <option value="updated_desc">Recently updated</option>
    </SelectField>
  );
}

interface ProductFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  categoryFilter: string;
  onCategoryChange: (value: string) => void;
  sort: ProductSort;
  onSortChange: (value: ProductSort) => void;
  sortDisabled: boolean;
}

export function ProductFilters({searchQuery, onSearchChange, categoryFilter, onCategoryChange, sort, onSortChange, sortDisabled}: ProductFiltersProps) {
  const wording = useStoreWording();
  const categories = useProductCategories().filter((category) => categoryStoreKinds(category.storeKinds).includes(wording.kind));

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <ProductSearchField value={searchQuery} onChange={onSearchChange} label={`Search ${wording.items}`} />
      <div className="flex gap-3">
        <SelectField label="Category" value={categoryFilter} onChange={onCategoryChange}>
          <option value="all">All categories</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </SelectField>
        <ProductSortSelect value={sort} onChange={onSortChange} disabled={sortDisabled} />
      </div>
    </div>
  );
}
