"use client";

import {useState, type FormEvent} from "react";
import {Search, X} from "lucide-react";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";

export interface AdminSearch {
  by: string;
  words: string;
}

interface AdminSearchFormProps {
  /** Names the search box for screen readers. */
  label: string;
  /** What can be searched by. Leave out when there is only one way. */
  fields?: Array<{value: string; label: string; placeholder: string}>;
  placeholder?: string;
  /** The search in use, or null. */
  value: AdminSearch | null;
  busy: boolean;
  onSearch: (search: AdminSearch | null) => void;
}

/** Searches only when the button or Enter is pressed. */
export function AdminSearchForm({label, fields, placeholder, value, busy, onSearch}: AdminSearchFormProps) {
  const [by, setBy] = useState(value?.by ?? fields?.[0].value ?? "");
  const [words, setWords] = useState(value?.words ?? "");
  const [error, setError] = useState("");
  const field = fields?.find((item) => item.value === by);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = words.trim();
    if (cleaned.length < 2) return setError("Type at least 2 letters or numbers.");
    setError("");
    onSearch({by, words: cleaned});
  };
  const clear = () => {
    setWords("");
    setError("");
    onSearch(null);
  };

  return (
    <form role="search" onSubmit={submit}>
      <div className="flex flex-col gap-2 sm:flex-row">
        {fields && (
          <label className="block shrink-0 sm:w-44">
            <span className="sr-only">Search by</span>
            <select data-admin-read-action value={by} onChange={(event) => setBy(event.target.value)} className={inputClass}>
              {fields.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
        )}
        <div className="flex min-w-0 flex-1 gap-2">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">{label}</span>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input data-admin-read-action type="text" enterKeyHint="search" maxLength={120} value={words} onChange={(event) => setWords(event.target.value)} placeholder={field?.placeholder ?? placeholder} aria-invalid={error !== ""} className={`${inputClass} !pl-10 !pr-11`} />
            {(words || value) && (
              <button data-admin-read-action type="button" aria-label="Clear search" onClick={clear} className={`absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 ${focusRing}`}><X aria-hidden="true" className="h-4 w-4" /></button>
            )}
          </label>
          <button data-admin-read-action type="submit" disabled={busy} className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>Search</button>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700">{error}</p>}
    </form>
  );
}
