"use client";

import {useEffect, useRef} from "react";
import type {LucideIcon} from "lucide-react";

export interface FilterTab {
  value: string;
  label: string;
  /** Leave out when the total is unknown; the tab then shows its icon. */
  count?: number;
  icon?: LucideIcon;
  /** The same color as the matching status badge in the list. */
  color?: string;
}

interface FilterTabsProps {
  /** Names the group for screen readers. */
  label: string;
  tabs: FilterTab[];
  value: string;
  onChange: (value: string) => void;
}

/** A row of pill buttons that filters the list below it. */
export function FilterTabs({label, tabs, value, onChange}: FilterTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);

  /* Keep the selected tab in view on phones, where the row scrolls sideways. */
  useEffect(() => {
    const list = listRef.current;
    const selected = list?.querySelector<HTMLElement>("[aria-pressed='true']");
    if (!list || !selected) return;
    list.scrollTo({left: selected.offsetLeft - (list.clientWidth - selected.offsetWidth) / 2});
  }, [value]);

  return (
    <div
      ref={listRef}
      role="group"
      aria-label={label}
      className="relative -mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map((tab) => {
        const selected = tab.value === value;

        return (
          <button
            key={tab.value}
            type="button"
            data-admin-read-action
            aria-pressed={selected}
            onClick={() => onChange(tab.value)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 ${
              selected
                ? "border-orange-600 bg-orange-600 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-800"
            }`}
          >
            {tab.count === undefined && tab.icon && (
              <span className={`-my-1 -ml-1.5 flex h-6 w-6 items-center justify-center rounded-full ${tab.color ?? ""}`}>
                <tab.icon aria-hidden="true" className="h-3.5 w-3.5" />
              </span>
            )}
            {tab.label}
            {tab.count !== undefined && <span
              className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums ${
                tab.count > 0 && tab.color
                  ? tab.color
                  : selected
                    ? "bg-white text-orange-700"
                    : "bg-slate-100 text-slate-600"
              }`}
            >
              {tab.count.toLocaleString("en-US")}
            </span>}
          </button>
        );
      })}
    </div>
  );
}
