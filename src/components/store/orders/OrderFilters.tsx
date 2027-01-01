"use client";

/*
  Search, date and export toolbar for store orders.
*/

import {useState} from "react";
import {CalendarDays, Download, Search, X} from "lucide-react";
import {DateInput} from "@/components/ui/DateInput";

interface OrderFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onClearFilters: () => void;
  hasFilters: boolean;
  fromDate: string;
  toDate: string;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onExport: () => void;
  exporting?: boolean;
  exportDisabled?: boolean;
}

const buttonClass = "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none";
const inputClass = "h-11 w-full rounded-xl border border-slate-200 bg-white text-base outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100 sm:text-sm";

export function OrderFilters({
  searchQuery,
  onSearchChange,
  onClearFilters,
  hasFilters,
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  onExport,
  exporting = false,
  exportDisabled = false,
}: OrderFiltersProps) {
  const hasDates = Boolean(fromDate || toDate);
  const [showDates, setShowDates] = useState(hasDates);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Search orders"
            placeholder="Customer, order or pickup code"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            className={`${inputClass} pl-10 pr-4`}
          />
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setShowDates((current) => !current)}
            aria-expanded={showDates}
            aria-controls="order-date-filters"
            className={`${buttonClass} ${hasDates ? "border-orange-300 bg-orange-50 text-orange-800" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
          >
            <CalendarDays aria-hidden="true" className="h-4 w-4" /> Dates
          </button>
          <button
            type="button"
            onClick={onExport}
            disabled={exportDisabled || exporting}
            title="Download all orders matching your filters as a CSV file"
            className={`${buttonClass} border-slate-200 bg-white text-slate-700 hover:bg-slate-50`}
          >
            <Download aria-hidden="true" className="h-4 w-4" /> {exporting ? "Exporting…" : "Export"}
          </button>
        </div>
      </div>

      {showDates && (
        <div id="order-date-filters" className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex sm:items-end">
          <label className="min-w-0 text-xs font-medium text-slate-600">
            Paid from
            <DateInput type="date" value={fromDate} max={toDate || undefined} onChange={(event) => onFromDateChange(event.target.value)} wrapperClassName="mt-1.5 sm:w-48" className={`${inputClass} pl-3.5`} />
          </label>
          <label className="min-w-0 text-xs font-medium text-slate-600">
            Paid through
            <DateInput type="date" value={toDate} min={fromDate || undefined} onChange={(event) => onToDateChange(event.target.value)} wrapperClassName="mt-1.5 sm:w-48" className={`${inputClass} pl-3.5`} />
          </label>
        </div>
      )}

      {hasFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-orange-700 outline-none hover:text-orange-800 focus-visible:ring-2 focus-visible:ring-orange-500"
        >
          <X aria-hidden="true" className="h-4 w-4" /> Clear filters
        </button>
      )}
    </div>
  );
}
