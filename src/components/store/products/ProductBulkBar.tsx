"use client";

import {X} from "lucide-react";

interface ProductBulkBarProps {
  count: number;
  saving: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
  onClear: () => void;
}

const buttonClass = "min-h-11 rounded-xl text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange-400 disabled:opacity-50";

/** Actions for the selected products. Stays in view while the list scrolls. */
export function ProductBulkBar({count, saving, onActivate, onDeactivate, onClear}: ProductBulkBarProps) {
  return (
    <div role="region" aria-label="Selected items" className="sticky bottom-4 z-30 mx-auto flex w-full max-w-lg items-center gap-2 rounded-2xl bg-slate-900 p-2 text-white shadow-xl">
      <button type="button" onClick={onClear} aria-label="Clear selection" className={`${buttonClass} flex w-11 shrink-0 items-center justify-center hover:bg-white/10`}>
        <X aria-hidden="true" className="h-5 w-5" />
      </button>
      <p aria-live="polite" className="mr-auto whitespace-nowrap text-sm font-medium tabular-nums">{saving ? "Saving…" : `${count} selected`}</p>
      <button type="button" disabled={saving} onClick={onDeactivate} className={`${buttonClass} bg-white/10 px-3 sm:px-4 hover:bg-white/20`}>Deactivate</button>
      <button type="button" disabled={saving} onClick={onActivate} className={`${buttonClass} bg-orange-600 px-3 sm:px-4 hover:bg-orange-700`}>Activate</button>
    </div>
  );
}
