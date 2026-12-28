/*
  Empty states for store orders.
*/

import {SearchX, ShoppingBag} from "lucide-react";

interface EmptyOrdersProps {
  business: string;
  /** Set when filters hide every order, so the owner can reset them. */
  onClearFilters?: () => void;
}

export function EmptyOrders({business, onClearFilters}: EmptyOrdersProps) {
  const Icon = onClearFilters ? SearchX : ShoppingBag;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600">
        <Icon aria-hidden="true" className="h-7 w-7" />
      </span>
      <h3 className="mt-4 text-lg font-semibold text-slate-900">{onClearFilters ? "No matching orders" : "No orders yet"}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
        {onClearFilters
          ? "Try another status, search or date range."
          : `New orders will show up here. Share your ${business} link with customers to get your first one.`}
      </p>
      {onClearFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-5 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white outline-none transition-colors hover:bg-orange-700 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
