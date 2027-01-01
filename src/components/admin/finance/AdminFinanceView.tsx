"use client";

import {useCallback, useMemo, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {AlertTriangle, CircleDollarSign, Search} from "lucide-react";
import {FinanceTotals} from "@/components/admin/finance/FinanceTotals";
import {MONEY_STATUS, MoneyRow} from "@/components/admin/finance/MoneyParts";
import {AdminList} from "@/components/admin/list/AdminList";
import {AdminSearchForm, type AdminSearch} from "@/components/admin/list/AdminSearchForm";
import {focusRing} from "@/components/store/StoreFormFields";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {usePagedList} from "@/hooks/usePagedList";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminMoneyRecord} from "@/types/adminWorkspace";
import {ORDER_SEARCH_FIELDS} from "@/utils/adminOrders";
import {MONEY_STATUSES, moneyRecord, type MoneyStatus, type MoneyView} from "@/utils/moneyRecords";

const VIEWS: Array<{value: MoneyView; label: string}> = [
  {value: "payouts", label: "Payouts"},
  {value: "orders", label: "By order"},
  {value: "refunds", label: "Refunds"},
];

/* Kept here so going back from an order keeps the search, without putting names in the address. */
const remembered: {search: AdminSearch | null} = {search: null};

/** Finds payouts and refunds. Opening the page only checks for problems. */
export function AdminFinanceView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const {can} = useAdminAccess();
  const {application: checked, failed: problemsFailed, reload: reloadProblems} = useApplicationReview(adminWorkspaceClientService.getFinanceProblems, adminWorkspaceClientService.getFinanceProblems.last);
  const problems = checked?.problems;
  const [search, setSearch] = useState(remembered.search);

  const view = VIEWS.find(({value}) => value === params.get("view")) ?? VIEWS[0];
  const requestedStatus = params.get("status");
  const status = requestedStatus === "all" ? "all" : MONEY_STATUSES[view.value].find((value) => value === requestedStatus) ?? "";

  const question = useMemo(() => ({
    view: view.value, ...(search ? {search: search.words, searchBy: search.by} : {}), ...(status ? {status} : {}),
  }), [search, status, view.value]);
  const toBatch = useCallback((result: {records: AdminMoneyRecord[]; nextCursor: string | null}) => {
    const now = Date.now();
    return {items: result.records.map((item) => moneyRecord(view.value, item, now)), nextCursor: result.nextCursor};
  }, [view.value]);
  const fetchRecords = useCallback(async (cursor?: string) => toBatch(await adminWorkspaceClientService.getMoneyRecords({...question, ...(cursor ? {cursor} : {})})), [question, toBatch]);
  const lastRecords = useCallback(() => {
    const last = adminWorkspaceClientService.getMoneyRecords.last(question);
    return last && toBatch(last);
  }, [question, toBatch]);
  const list = usePagedList(search || status ? fetchRecords : null, lastRecords);

  const hrefFor = (nextView: MoneyView, nextStatus = "") => {
    const next = new URLSearchParams({...(nextView === "payouts" ? {} : {view: nextView}), ...(nextStatus ? {status: nextStatus} : {})});
    return next.size > 0 ? `${pathname}?${next}` : pathname;
  };
  const changeSearch = (next: AdminSearch | null) => {
    remembered.search = next;
    list.firstPage();
    setSearch(next);
  };

  const retryText = can("operations") ? "Read the reason, then try again in System operations." : "Ask an admin with access to System operations to try again.";
  const notices: Array<{view: MoneyView; status: MoneyStatus; count: number; one: string; many: string; text: string}> = problems ? [
    {view: "refunds" as const, status: "failed" as const, count: problems.failedRefunds, one: "1 refund failed", many: "refunds failed", text: retryText},
    {view: "refunds" as const, status: "stuck" as const, count: problems.stuckRefunds, one: "1 refund is stuck", many: "refunds are stuck", text: "Customers may still be waiting for this money. LIA normally sends it within minutes."},
    {view: "payouts" as const, status: "failed" as const, count: problems.failedPayouts, one: "1 payout failed", many: "payouts failed", text: retryText},
    {view: "payouts" as const, status: "stuck" as const, count: problems.stuckPayouts, one: "1 payout is stuck", many: "payouts are stuck", text: "Check that payouts aren’t paused in Platform settings."},
  ].filter(({count}) => count > 0) : [];

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Payouts & refunds</h1>
        <p className="mt-1 text-sm text-slate-500">Search for money LIA sent, or choose a status</p>
      </header>

      {problemsFailed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">LIA couldn’t check for failed or stuck payments. Check your connection and try again.</p>
          <button data-admin-read-action type="button" onClick={() => void reloadProblems()} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
        </div>
      )}
      {notices.map((notice) => (
        <div key={`${notice.view}-${notice.status}`} role="status" className="flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-red-700" />
          <div className="min-w-0 flex-1 basis-52">
            <p className="text-sm font-semibold text-red-900">{notice.count === 1 ? notice.one : `${notice.count} ${notice.many}`}</p>
            <p className="mt-0.5 text-sm text-red-800">{notice.text}</p>
          </div>
          <Link href={hrefFor(notice.view, notice.status)} scroll={false} onClick={() => changeSearch(null)} className={`inline-flex h-11 items-center rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>See {notice.count === 1 ? "it" : "them"}</Link>
        </div>
      ))}

      <FinanceTotals />

      <nav aria-label="Payouts and refunds" className="-mx-4 overflow-x-auto border-b border-slate-200 px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        <ul className="flex gap-1">
          {VIEWS.map(({value, label}) => (
            <li key={value}>
              <Link href={hrefFor(value)} scroll={false} onClick={list.firstPage} aria-current={value === view.value ? "page" : undefined} className={`flex h-12 items-center whitespace-nowrap border-b-2 px-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:px-4 ${value === view.value ? "border-orange-600 text-orange-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}>{label}</Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-3">
        {/* The key empties the box when a notice above clears the search. */}
        <AdminSearchForm key={search ? "searching" : "empty"} label={`Search ${view.label.toLowerCase()}`} fields={ORDER_SEARCH_FIELDS} value={search} busy={list.loading} onSearch={changeSearch} />
        <FilterTabs
          label="Filter by status"
          tabs={[{value: "all", label: "All"}, ...MONEY_STATUSES[view.value].map((value) => ({...MONEY_STATUS[value], value}))]}
          value={status}
          onChange={(next) => { list.firstPage(); router.replace(hrefFor(view.value, next === status ? "" : next), {scroll: false}); }}
        />
      </div>

      <AdminList
        list={list}
        people={view.value === "refunds" ? "refunds" : view.value === "orders" ? "orders" : "payouts"}
        rowKey={(record) => record.id}
        empty={search || status
          ? {icon: CircleDollarSign, title: "Nothing found", text: search ? "Check the spelling, or choose another way to search or status." : "Choose another status, or All."}
          : {icon: Search, title: view.value === "refunds" ? "Find a refund" : "Find a payout", text: "Search by order number, customer, store or driver. Or choose a status above; All shows the newest first."}}
      >
        {(record) => <MoneyRow record={record} linked={can("orders")} />}
      </AdminList>
    </div>
  );
}
