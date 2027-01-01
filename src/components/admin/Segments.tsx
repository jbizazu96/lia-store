"use client";

import {focusRing} from "@/components/store/StoreFormFields";

interface SegmentsProps<Value extends string> {
  /** Names the group for screen readers. */
  label: string;
  options: ReadonlyArray<{value: Value; label: string}>;
  value: Value;
  onChange: (value: Value) => void;
  className?: string;
}

/** Two to four ways to look at the same thing, one of them chosen. */
export function Segments<Value extends string>({label, options, value, onChange, className = ""}: SegmentsProps<Value>) {
  return (
    <div role="group" aria-label={label} className={`flex shrink-0 rounded-xl bg-slate-200/60 p-1 sm:w-fit ${className}`}>
      {options.map((option) => (
        <button key={option.value} data-admin-read-action type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)} className={`min-h-9 flex-1 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition-colors sm:px-4 ${focusRing} ${option.value === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>{option.label}</button>
      ))}
    </div>
  );
}
