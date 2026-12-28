"use client";

import {useStoreWording} from "@/hooks/useStoreWording";
import type {ProductStatusFilter, StoreProductStats} from "@/hooks/useStoreProducts";

interface ProductStatusTabsProps {
  stats: StoreProductStats;
  value: ProductStatusFilter;
  onChange: (value: ProductStatusFilter) => void;
}

interface StatusTab {
  value: ProductStatusFilter;
  label: string;
  count?: number;
  needsAttention?: boolean;
}

/** Store-wide product counts that also filter the list below. */
export function ProductStatusTabs({stats, value, onChange}: ProductStatusTabsProps) {
  const wording = useStoreWording();
  const tabs: StatusTab[] = [
    {value: "all", label: "All", count: stats.totalProducts},
    {value: "active", label: "Active", count: stats.activeProducts},
    {value: "inactive", label: "Inactive", count: Math.max(0, stats.totalProducts - stats.activeProducts)},
    /* The server does not return a store-wide low stock count. */
    ...(wording.countsStock ? [{value: "low_stock" as const, label: "Low stock"}] : []),
    {value: "out_of_stock", label: wording.countsStock ? "Out of stock" : "Sold out", count: stats.outOfStockProducts, needsAttention: true},
    {value: "image_issues", label: "Image issues", count: stats.imageIssueProducts, needsAttention: true},
  ];

  return (
    <div
      role="group"
      aria-label={`Filter ${wording.items} by status`}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map((tab) => {
        const selected = tab.value === value;
        const attention = tab.needsAttention && Boolean(tab.count);

        return (
          <button
            key={tab.value}
            type="button"
            aria-pressed={selected}
            onClick={(event) => {
              onChange(tab.value);
              event.currentTarget.scrollIntoView({block: "nearest", inline: "center"});
            }}
            className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 ${
              selected
                ? "border-orange-600 bg-orange-600 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-800"
            }`}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span
                className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums ${
                  selected ? "bg-white text-orange-700" : attention ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-600"
                }`}
              >
                {tab.count.toLocaleString("en-US")}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
