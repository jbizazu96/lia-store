"use client";

import {useRef, useState} from "react";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {Search, SearchX, ShoppingBag} from "lucide-react";
import {AdminOrderRow} from "@/components/admin/orders/AdminOrderRow";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {OrderStatusTabs} from "@/components/store/orders/OrderStatusTabs";
import {ORDER_STATUS_CONFIG} from "@/config/orderStatus";
import {useAdminOrders} from "@/hooks/useAdminOrders";
import {matchesOrderSearch, ORDER_ISSUES} from "@/utils/adminOrders";
import {listPage} from "@/utils/listPage";

const PAGE_SIZE = 15;
const secondaryButton = `inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 ${focusRing}`;
const primaryButton = `inline-flex h-11 items-center justify-center rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 ${focusRing}`;

export function AdminOrdersView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const requestedStatus = params.get("status") ?? "";
  const status = requestedStatus in ORDER_STATUS_CONFIG ? requestedStatus : "all";
  const issue = ORDER_ISSUES.find(({value}) => value === params.get("issue"))?.value ?? "all";
  const [search, setSearch] = useState("");
  const [requestedPage, setRequestedPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);
  const {orders, loading, failed, hasMore, loadMore, reload} = useAdminOrders(status, issue);

  const searching = search.trim() !== "";
  const matches = orders.filter((order) => matchesOrderSearch(order, search));
  const current = listPage(matches, requestedPage, PAGE_SIZE);
  const filtered = searching || status !== "all" || issue !== "all";

  /* Filters live in the address, so coming back from an order keeps them. */
  const setFilters = (next: {status?: string; issue?: string}) => {
    const query = new URLSearchParams();
    const values = {status, issue, ...next};
    if (values.status !== "all") query.set("status", values.status);
    if (values.issue !== "all") query.set("issue", values.issue);
    setRequestedPage(1);
    router.replace(query.size ? `${pathname}?${query}` : pathname, {scroll: false});
  };
  const clearFilters = () => {
    setSearch("");
    setFilters({status: "all", issue: "all"});
  };

  const goToPage = async (page: number) => {
    /* Fetch the next batch first when this page would come up short. */
    if (page * PAGE_SIZE > matches.length && hasMore && !searching && !await loadMore()) return;
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Orders & delivery</h1>
        <p className="mt-1 text-sm text-slate-500">Every paid order on LIA, newest first</p>
      </header>

      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <label className="relative block">
            <span className="sr-only">Search orders</span>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setRequestedPage(1);
              }}
              placeholder="Order, customer, store or driver"
              className={`${inputClass} pl-10`}
            />
          </label>
          <label className="block">
            <span className="sr-only">Delivery problem</span>
            <select value={issue} onChange={(event) => setFilters({issue: event.target.value})} className={inputClass}>
              <option value="all">With or without problems</option>
              {ORDER_ISSUES.map(({value, label}) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
        <OrderStatusTabs value={status} onChange={(value) => setFilters({status: value})} />
      </div>

      <div ref={topRef} aria-busy={loading} className="scroll-mt-20 space-y-5 md:scroll-mt-8">
        {failed && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">The orders didn’t load. Check your connection and try again.</p>
            <button data-admin-read-action type="button" onClick={() => void (orders.length > 0 && hasMore ? loadMore() : reload())} className={secondaryButton}>Try again</button>
          </div>
        )}

        {loading && orders.length === 0 ? (
          <div role="status" aria-label="Loading orders" className="animate-pulse divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
            {Array.from({length: 6}, (_, index) => (
              <div key={index} className="flex items-center gap-4 px-5 py-5">
                <span className="h-11 w-11 rounded-full bg-slate-100" />
                <span className="h-4 flex-1 rounded bg-slate-100" />
                <span className="h-4 w-20 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : current.items.length > 0 ? (
          <ul className={`divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-opacity ${loading ? "opacity-60" : ""}`}>
            {current.items.map((order) => <li key={order.id}><AdminOrderRow order={order} /></li>)}
          </ul>
        ) : !failed && (
          <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600">
              {filtered ? <SearchX aria-hidden="true" className="h-7 w-7" /> : <ShoppingBag aria-hidden="true" className="h-7 w-7" />}
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{filtered ? "No matching orders" : "No orders yet"}</h2>
            <p className="mt-1 text-sm text-slate-500">{filtered ? "Try another search, status or problem." : "Paid orders will show up here."}</p>
            {filtered && <button data-admin-read-action type="button" onClick={clearFilters} className={`mt-5 ${primaryButton}`}>Clear filters</button>}
          </div>
        )}

        {searching && hasMore && !failed && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-100 p-4">
            <p className="text-sm text-slate-700">Searched the newest {orders.length} orders{status !== "all" || issue !== "all" ? " in this filter" : ""}.</p>
            <button data-admin-read-action type="button" disabled={loading} onClick={() => void loadMore()} className={secondaryButton}>{loading ? "Searching…" : "Search older orders"}</button>
          </div>
        )}

        {(matches.length > PAGE_SIZE || (hasMore && !searching && matches.length > 0)) && (
          <StorePagination
            label="Order pages"
            page={current.page}
            pageSize={PAGE_SIZE}
            visibleCount={current.items.length}
            totalCount={hasMore ? null : matches.length}
            hasNext={current.hasNext || (hasMore && !searching)}
            disabled={loading}
            onPrevious={() => void goToPage(current.page - 1)}
            onNext={() => void goToPage(current.page + 1)}
          />
        )}
      </div>
    </div>
  );
}
