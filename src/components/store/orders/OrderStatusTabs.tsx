"use client";

import {useEffect, useRef} from "react";
import {ORDER_STATUS_CONFIG} from "@/config/orderStatus";

export interface OrderStatusCounts {
  total: number;
  pending: number;
  accepted: number;
  preparing: number;
  readyForPickup: number;
  outForDelivery: number;
  completed: number;
  cancelled: number;
}

interface OrderStatusTabsProps {
  counts: OrderStatusCounts;
  value: string;
  onChange: (value: string) => void;
}

/** Store-wide order counts that also filter the list below. */
export function OrderStatusTabs({counts, value, onChange}: OrderStatusTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const tabs = [
    {value: "all", label: "All", count: counts.total},
    {value: "pending", label: ORDER_STATUS_CONFIG.pending.label, count: counts.pending},
    {value: "accepted", label: ORDER_STATUS_CONFIG.accepted.label, count: counts.accepted},
    {value: "preparing", label: ORDER_STATUS_CONFIG.preparing.label, count: counts.preparing},
    {value: "ready_for_pickup", label: "Ready", count: counts.readyForPickup},
    {value: "out_for_delivery", label: "Delivering", count: counts.outForDelivery},
    {value: "completed", label: ORDER_STATUS_CONFIG.completed.label, count: counts.completed},
    {value: "cancelled", label: ORDER_STATUS_CONFIG.cancelled.label, count: counts.cancelled},
  ];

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
      aria-label="Filter orders by status"
      className="relative -mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map((tab) => {
        const selected = tab.value === value;
        /* The same color as the status badge on the order cards. */
        const statusColor = tab.value in ORDER_STATUS_CONFIG ? ORDER_STATUS_CONFIG[tab.value as keyof typeof ORDER_STATUS_CONFIG].color : "";

        return (
          <button
            key={tab.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(tab.value)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 ${
              selected
                ? "border-orange-600 bg-orange-600 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-800"
            }`}
          >
            {tab.label}
            <span
              className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums ${
                tab.count > 0 && statusColor
                  ? statusColor
                  : selected
                    ? "bg-white text-orange-700"
                    : "bg-slate-100 text-slate-600"
              }`}
            >
              {tab.count.toLocaleString("en-US")}
            </span>
          </button>
        );
      })}
    </div>
  );
}
