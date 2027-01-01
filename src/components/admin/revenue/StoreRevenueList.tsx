"use client";

import {useRef, useState} from "react";
import {ChevronDown, Search, Store} from "lucide-react";
import {cardClass, MoneyBreakdown, ShareBar} from "@/components/admin/revenue/RevenueParts";
import {inputClass} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {formatCents} from "@/utils/adminOrders";
import {listPage} from "@/utils/listPage";
import {liaLines, storeLines, type StoreRevenue} from "@/utils/platformRevenue";

const PAGE_SIZE = 15;

export function StoreRevenueList({stores}: {stores: StoreRevenue[]}) {
  const [search, setSearch] = useState("");
  const [requestedPage, setRequestedPage] = useState(1);
  const [openId, setOpenId] = useState("");
  const topRef = useRef<HTMLDivElement>(null);
  const query = search.trim().toLowerCase();
  const shown = stores.filter(({storeName}) => storeName.toLowerCase().includes(query)).sort((a, b) => b.netLiaRevenue - a.netLiaRevenue);
  const highest = Math.max(0, ...stores.map(({netLiaRevenue}) => netLiaRevenue));
  const current = listPage(shown, requestedPage, PAGE_SIZE);
  const goToPage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  return (
    <div ref={topRef} className="scroll-mt-20 space-y-5 md:scroll-mt-20">
      {stores.length > PAGE_SIZE && (
        <label className="relative block">
          <span className="sr-only">Search stores</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type="search" value={search} placeholder="Store name" onChange={(event) => { setSearch(event.target.value); setRequestedPage(1); }} className={`${inputClass} !pl-11`} />
        </label>
      )}
      {shown.length === 0 ? (
        <div className={`${cardClass} px-6 py-16 text-center`}>
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Store aria-hidden="true" className="h-7 w-7" /></span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">{query ? "No stores found" : "Nothing here yet"}</h2>
          <p className="mt-1 text-sm text-slate-500">{query ? "Try another name." : "No store finished an order in this period."}</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">What LIA keeps from each store</h2>
            <p className="text-sm text-slate-600">The most first. Open a store to see how it adds up.</p>
          </div>
          <ul className={`divide-y divide-slate-100 overflow-hidden ${cardClass}`}>
            {current.items.map((store) => {
              const open = store.storeId === openId;
              return (
                <li key={store.storeId}>
                  <button data-admin-read-action type="button" aria-expanded={open} aria-controls={`revenue-${store.storeId}`} onClick={() => setOpenId(open ? "" : store.storeId)} className="flex w-full items-center gap-3 px-4 py-4 text-left outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5">
                    <span aria-hidden="true" className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-600 sm:flex"><Store className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-semibold text-slate-900">{store.storeName}</span>
                      <span className="mt-0.5 block text-sm text-slate-600">{store.orderCount.toLocaleString("en-US")} {store.orderCount === 1 ? "order" : "orders"} · {formatCents(store.grossProductSales)} sales</span>
                      <span className="mt-2 block max-w-md"><ShareBar share={highest > 0 ? store.netLiaRevenue / highest : 0} /></span>
                    </span>
                    <span className="min-w-20 shrink-0 text-right">
                      <span className="block font-semibold tabular-nums text-slate-900">{formatCents(store.netLiaRevenue)}</span>
                      <span className="block text-sm text-slate-600">LIA keeps</span>
                    </span>
                    <ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
                  </button>
                  {open && (
                    <div id={`revenue-${store.storeId}`} className="grid gap-6 border-t border-slate-100 px-4 py-5 sm:px-5 lg:grid-cols-2 lg:gap-8">
                      <section>
                        <h3 className="text-sm font-semibold text-slate-900">Store</h3>
                        <MoneyBreakdown lines={storeLines(store)} result={{label: "Store earns", amount: store.netStoreAllocation}} />
                      </section>
                      <section>
                        <h3 className="text-sm font-semibold text-slate-900">LIA</h3>
                        <MoneyBreakdown lines={liaLines(store)} result={{label: "LIA keeps", amount: store.netLiaRevenue}} />
                      </section>
                      <p className="text-sm text-slate-600 lg:col-span-2">
                        Customers paid {formatCents(store.grossCustomerPayments)}{store.customerRefunds > 0 && ` and got ${formatCents(store.customerRefunds)} back`}. Drivers earned {formatCents(store.driverAllocation)}{store.driverTips > 0 && `, including ${formatCents(store.driverTips)} in tips`}.
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {shown.length > PAGE_SIZE && (
        <StorePagination label="Store pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={shown.length} hasNext={current.hasNext} disabled={false} onPrevious={() => goToPage(current.page - 1)} onNext={() => goToPage(current.page + 1)} />
      )}
    </div>
  );
}
