"use client";

import {useRef, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {AlertTriangle, CheckCircle, CircleDollarSign, Clock, RotateCcw, Search, XCircle} from "lucide-react";
import {MONEY_STATUS, MoneyRow} from "@/components/admin/finance/MoneyParts";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import {formatCents} from "@/utils/adminOrders";
import {listPage} from "@/utils/listPage";
import {matchesMoneySearch, moneyRecords, type MoneyStatus, type MoneyView} from "@/utils/moneyRecords";

const PAGE_SIZE = 15;
/** The server sends only the newest records of each kind. */
const SERVER_LIMIT = 100;
const VIEWS: Array<{value: MoneyView; label: string; empty: string}> = [
  {value: "payouts", label: "Payouts", empty: "Payouts to stores and drivers show here after their orders are completed."},
  {value: "orders", label: "By order", empty: "Each completed order shows here with what the store and driver earned."},
  {value: "refunds", label: "Refunds", empty: "Money returned to customers shows here."},
];
const STATUSES = Object.keys(MONEY_STATUS) as MoneyStatus[];

async function loadFinance() {
  const overview = await adminWorkspaceClientService.getFinanceOverview();
  return {metrics: overview.metrics, records: moneyRecords(overview, Date.now())};
}

export function AdminFinanceView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const {can} = useAdminAccess();
  const {application: loaded, failed, reload} = useApplicationReview(loadFinance);
  const [search, setSearch] = useState("");
  const [requestedPage, setRequestedPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);

  const view = VIEWS.find(({value}) => value === params.get("view")) ?? VIEWS[0];
  const filter = STATUSES.find((status) => status === params.get("status")) ?? "all";
  const records = loaded?.records[view.value] ?? [];
  const found = records.filter((record) => matchesMoneySearch(record, search));
  const shown = filter === "all" ? found : found.filter(({status}) => status === filter);
  const current = listPage(shown, requestedPage, PAGE_SIZE);
  const countOf = (kind: MoneyView, wanted: MoneyStatus) => loaded?.records[kind].filter(({status}) => status === wanted).length ?? 0;

  const hrefFor = (nextView: MoneyView, status: string = "all") => {
    const next = new URLSearchParams();
    if (nextView !== "payouts") next.set("view", nextView);
    if (status !== "all") next.set("status", status);
    return next.size > 0 ? `${pathname}?${next}` : pathname;
  };

  const goToPage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  /* The server counts only refunds still on their way; failed ones weren't sent either. */
  const unsentRefunds = (loaded?.metrics.pendingRefunds ?? 0) + countOf("refunds", "failed");
  const tiles = loaded && [
    {label: "Paid to stores and drivers", value: formatCents(loaded.metrics.completedTransferAmount), icon: CheckCircle, color: "bg-green-50 text-green-700"},
    {label: "Waiting to be paid", value: formatCents(loaded.metrics.pendingTransferAmount), icon: Clock, color: loaded.metrics.pendingTransferAmount > 0 ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-500"},
    {label: "Failed payouts", value: loaded.metrics.failedTransfers.toLocaleString("en-US"), icon: XCircle, color: loaded.metrics.failedTransfers > 0 ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-500"},
    {label: "Refunds not sent yet", value: unsentRefunds.toLocaleString("en-US"), icon: RotateCcw, color: unsentRefunds > 0 ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-500"},
  ];

  const retryText = can("operations") ? "Read the reason, then try again in System operations." : "Ask an admin with access to System operations to try again.";
  const notices = [
    {view: "refunds" as const, status: "failed" as const, one: "1 refund failed", many: "refunds failed", text: retryText},
    {view: "refunds" as const, status: "stuck" as const, one: "1 refund is stuck", many: "refunds are stuck", text: "Customers may still be waiting for this money. LIA normally sends it within minutes."},
    {view: "payouts" as const, status: "failed" as const, one: "1 payout failed", many: "payouts failed", text: retryText},
    {view: "payouts" as const, status: "stuck" as const, one: "1 payout is stuck", many: "payouts are stuck", text: "Check that payouts aren’t paused in Platform settings."},
  ].map((notice) => ({...notice, count: countOf(notice.view, notice.status)})).filter(({count}) => count > 0);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Payouts & refunds</h1>
        <p className="mt-1 text-sm text-slate-500">Money LIA sends to stores, drivers and customers</p>
      </header>

      {failed && !loaded && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">This page didn’t load. Check your connection and try again.</p>
          <button data-admin-read-action type="button" onClick={() => void reload()} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
        </div>
      )}
      {!loaded && !failed && (
        <div role="status" aria-label="Loading payouts and refunds" className="animate-pulse space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{Array.from({length: 4}, (_, index) => <div key={index} className="h-32 rounded-2xl bg-slate-200/70" />)}</div>
          <div className="h-96 rounded-2xl bg-slate-200/50" />
        </div>
      )}

      {tiles && (
        <>
          {notices.map((notice) => (
            <div key={`${notice.view}-${notice.status}`} role="status" className="flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
              <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-red-700" />
              <div className="min-w-0 flex-1 basis-52">
                <p className="text-sm font-semibold text-red-900">{notice.count === 1 ? notice.one : `${notice.count} ${notice.many}`}</p>
                <p className="mt-0.5 text-sm text-red-800">{notice.text}</p>
              </div>
              <Link href={hrefFor(notice.view, notice.status)} scroll={false} onClick={() => { setSearch(""); setRequestedPage(1); }} className={`inline-flex h-11 items-center rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>See {notice.count === 1 ? "it" : "them"}</Link>
            </div>
          ))}

          <ul aria-label="Totals" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {tiles.map(({label, value, icon: Icon, color}) => (
              <li key={label} className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
                <span aria-hidden="true" className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}><Icon className="h-5 w-5" /></span>
                <p className="mt-3 break-words text-lg font-bold tracking-tight tabular-nums text-slate-900 sm:text-2xl">{value}</p>
                <p className="mt-0.5 text-sm text-slate-500">{label}</p>
              </li>
            ))}
          </ul>

          <nav aria-label="Payouts and refunds" className="-mx-4 overflow-x-auto border-b border-slate-200 px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
            <ul className="flex gap-1">
              {VIEWS.map(({value, label}) => (
                <li key={value}>
                  <Link href={hrefFor(value)} scroll={false} onClick={() => setRequestedPage(1)} aria-current={value === view.value ? "page" : undefined} className={`flex h-12 items-center whitespace-nowrap border-b-2 px-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:px-4 ${value === view.value ? "border-orange-600 text-orange-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div ref={topRef} className="scroll-mt-20 space-y-5 md:scroll-mt-8">
            {records.length > 0 && (
              <>
                <label className="relative block">
                  <span className="sr-only">Search {view.label.toLowerCase()}</span>
                  <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input type="search" value={search} placeholder="Order number or amount" onChange={(event) => { setSearch(event.target.value); setRequestedPage(1); }} className={`${inputClass} !pl-11`} />
                </label>
                <FilterTabs
                  label="Filter by status"
                  tabs={[{value: "all", label: "All", count: found.length}, ...STATUSES.filter((status) => status === filter || records.some((record) => record.status === status)).map((status) => ({...MONEY_STATUS[status], value: status, count: found.filter((record) => record.status === status).length}))]}
                  value={filter}
                  onChange={(status) => { setRequestedPage(1); router.replace(hrefFor(view.value, status), {scroll: false}); }}
                />
              </>
            )}
            {current.items.length > 0 ? (
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                {current.items.map((record) => <li key={record.id}><MoneyRow record={record} linked={can("orders")} /></li>)}
              </ul>
            ) : (
              <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><CircleDollarSign aria-hidden="true" className="h-7 w-7" /></span>
                <h2 className="mt-4 text-lg font-semibold text-slate-900">{records.length === 0 ? "Nothing here yet" : "Nothing found"}</h2>
                <p className="mt-1 text-sm text-slate-500">{records.length === 0 ? view.empty : "Try another search or choose All."}</p>
              </div>
            )}
            {shown.length > PAGE_SIZE && (
              <StorePagination label={`${view.label} pages`} page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={shown.length} hasNext={current.hasNext} disabled={false} onPrevious={() => goToPage(current.page - 1)} onNext={() => goToPage(current.page + 1)} />
            )}
            {records.length >= SERVER_LIMIT && <p className="text-center text-sm text-slate-500">Only the newest {SERVER_LIMIT} are listed. The totals above include all of them.</p>}
          </div>
        </>
      )}
    </div>
  );
}
