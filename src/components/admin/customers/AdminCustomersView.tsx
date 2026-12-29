"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {ChevronRight, Search, SearchX, Users} from "lucide-react";
import {CUSTOMER_STATUS, CustomerAvatar, CustomerStatusBadge} from "@/components/admin/customers/CustomerParts";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useListBatches} from "@/hooks/useListBatches";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminCustomerListItem} from "@/types/adminWorkspace";
import {listPage} from "@/utils/listPage";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const PAGE_SIZE = 15;
const SEARCH_DELAY_MS = 300;
const secondaryButton = `inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 ${focusRing}`;

/* Kept here so going back from a customer keeps the search, without putting names or emails in the address. */
const remembered = {search: ""};

function CustomerRow({customer, href}: {customer: AdminCustomerListItem; href: string}) {
  return (
    <Link href={href} className="group flex items-center gap-3 px-4 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5">
      <CustomerAvatar name={customer.name} imageUrl={customer.profileImageUrl} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 break-words text-sm font-semibold text-slate-900">{customer.name}</span>
          {customer.accountStatus === "suspended" && <CustomerStatusBadge status="suspended" />}
        </span>
        <span className="mt-0.5 block break-words text-sm text-slate-600">{[customer.email, customer.phone].filter(Boolean).join(" · ") || "No contact details"}</span>
        {customer.createdAt && <span className="mt-1 block text-xs text-slate-500">Joined {formatOrderDateOnly(new Date(customer.createdAt))}</span>}
      </span>
      <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
    </Link>
  );
}

export function AdminCustomersView() {
  const router = useRouter();
  const pathname = usePathname();
  const requestedStatus = useSearchParams().get("status");
  const status = requestedStatus === "active" || requestedStatus === "suspended" ? requestedStatus : "all";
  const [search, setSearch] = useState(remembered.search);
  const [query, setQuery] = useState(remembered.search);
  const [requestedPage, setRequestedPage] = useState(1);
  const [counts, setCounts] = useState<{total: number; active: number; suspended: number} | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  /* The server searches every customer, so wait for a pause in typing. */
  useEffect(() => {
    const timer = window.setTimeout(() => {
      remembered.search = search.trim();
      setQuery(search.trim());
      setRequestedPage(1);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  const {items: customers, loading, failed, hasMore, loadMore, reload} = useListBatches(useCallback(async (cursor?: string) => {
    const result = await adminWorkspaceClientService.getCustomers({search: query, status, ...(cursor ? {cursor} : {})});
    setCounts(result.counts);
    return {items: result.customers, nextCursor: result.nextCursor};
  }, [query, status]));
  const current = listPage(customers, requestedPage, PAGE_SIZE);
  const filtered = query !== "" || status !== "all";

  const setStatus = (next: string) => {
    setRequestedPage(1);
    router.replace(next === "all" ? pathname : `${pathname}?status=${next}`, {scroll: false});
  };

  const goToPage = async (page: number) => {
    if (page * PAGE_SIZE > customers.length && hasMore && !await loadMore()) return;
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  const tabs = [
    {value: "all", label: "All", count: counts?.total ?? 0},
    {...CUSTOMER_STATUS.active, value: "active", count: counts?.active ?? 0},
    {...CUSTOMER_STATUS.suspended, value: "suspended", count: counts?.suspended ?? 0},
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Customers</h1>
        <p className="mt-1 text-sm text-slate-500">Everyone with a customer account on LIA</p>
      </header>

      <div className="space-y-3">
        <label className="relative block">
          <span className="sr-only">Search customers</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, email or phone" className={`${inputClass} pl-10`} />
        </label>
        <FilterTabs label="Filter customers by status" tabs={tabs} value={status} onChange={setStatus} />
      </div>

      <div ref={topRef} aria-busy={loading} className="scroll-mt-20 space-y-5 md:scroll-mt-8">
        {failed && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">The customers didn’t load. Check your connection and try again.</p>
            <button data-admin-read-action type="button" disabled={loading} onClick={() => void (customers.length > 0 && hasMore ? loadMore() : reload())} className={secondaryButton}>Try again</button>
          </div>
        )}

        {loading && customers.length === 0 ? (
          <div role="status" aria-label="Loading customers" className="animate-pulse divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
            {Array.from({length: 6}, (_, index) => (
              <div key={index} className="flex items-center gap-4 px-5 py-5">
                <span className="h-11 w-11 rounded-full bg-slate-100" />
                <span className="h-4 w-1/2 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : current.items.length > 0 ? (
          <ul className={`divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-opacity ${loading ? "opacity-60" : ""}`}>
            {current.items.map((customer) => <li key={customer.id}><CustomerRow customer={customer} href={`${pathname}/${customer.id}${status === "all" ? "" : `?from=${status}`}`} /></li>)}
          </ul>
        ) : !failed && (
          <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600">
              {filtered ? <SearchX aria-hidden="true" className="h-7 w-7" /> : <Users aria-hidden="true" className="h-7 w-7" />}
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{query ? "No matching customers" : status === "suspended" ? "No suspended customers" : "No customers yet"}</h2>
            <p className="mt-1 text-sm text-slate-500">{query ? "Try another name, email or phone number." : status === "suspended" ? "Every account is active." : "New accounts will show up here."}</p>
            {query && <button data-admin-read-action type="button" onClick={() => setSearch("")} className={`mt-5 ${secondaryButton}`}>Clear search</button>}
          </div>
        )}

        {(customers.length > PAGE_SIZE || (hasMore && customers.length > 0)) && (
          <StorePagination
            label="Customer pages"
            page={current.page}
            pageSize={PAGE_SIZE}
            visibleCount={current.items.length}
            totalCount={hasMore ? null : customers.length}
            hasNext={current.hasNext || hasMore}
            disabled={loading}
            onPrevious={() => void goToPage(current.page - 1)}
            onNext={() => void goToPage(current.page + 1)}
          />
        )}
      </div>
    </div>
  );
}
