"use client";

import {useCallback, useMemo, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {CircleDollarSign} from "lucide-react";
import {FinanceTotals} from "@/components/admin/finance/FinanceTotals";
import {FixFirst} from "@/components/admin/finance/FixFirst";
import {MONEY_STATUS, MoneyRow, useMoneyRetry} from "@/components/admin/finance/MoneyParts";
import {AdminList} from "@/components/admin/list/AdminList";
import {AdminSearchForm, type AdminSearch} from "@/components/admin/list/AdminSearchForm";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {LoadFailed, requestCardClass} from "@/components/admin/requests/RequestParts";
import {Segments} from "@/components/admin/Segments";
import {focusRing} from "@/components/store/StoreFormFields";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {usePagedList} from "@/hooks/usePagedList";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminFinanceProblems, AdminMoneyRecord} from "@/types/adminWorkspace";
import {ORDER_SEARCH_FIELDS} from "@/utils/adminOrders";
import {MONEY_STATUSES, moneyDay, moneyRecord, type MoneyRecord, type MoneyView} from "@/utils/moneyRecords";

const VIEWS: Array<{value: MoneyView; label: string; people: string; newest: string; text: string}> = [
  {value: "payouts", label: "Payouts", people: "payouts", newest: "Newest payouts", text: "Money LIA sent to stores and drivers."},
  {value: "orders", label: "By order", people: "orders", newest: "Newest orders", text: "What the store and the driver get for each finished order."},
  {value: "refunds", label: "Refunds", people: "refunds", newest: "Newest refunds", text: "Money LIA gave back to customers."},
];

/* Kept here so going back from an order keeps the search, without putting names in the address. */
const remembered: {search: AdminSearch | null} = {search: null};

const many = (count: number, one: string) => `${count.toLocaleString("en-US")} ${one}${count === 1 ? "" : "s"}`;

function topWords(problems: AdminFinanceProblems | undefined) {
  if (!problems) return {title: "Payouts and refunds", text: "Money LIA sends to stores, drivers and customers.", total: 0};
  const refunds = problems.failedRefunds + problems.stuckRefunds;
  const payouts = problems.failedPayouts + problems.stuckPayouts;
  const total = refunds + payouts;
  if (total === 0) return {title: "No payment needs you", text: "Nothing failed and nothing is stuck.", total};
  return {title: total === 1 ? "1 payment needs you" : `${total.toLocaleString("en-US")} payments need you`, text: `${[refunds > 0 && many(refunds, "refund"), payouts > 0 && many(payouts, "payout")].filter(Boolean).join(" and ")} didn’t arrive yet.`, total};
}

/** Money LIA sends. Opens with what failed or is stuck; everything else is found by a search or a status. */
export function AdminFinanceView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const {can} = useAdminAccess();
  const {application: checked, failed: problemsFailed, reload: reloadProblems} = useApplicationReview(adminWorkspaceClientService.getFinanceProblems, adminWorkspaceClientService.getFinanceProblems.last);
  const [search, setSearch] = useState(remembered.search);
  const {retryFor, dialog} = useMoneyRetry();

  const view = VIEWS.find(({value}) => value === params.get("view")) ?? VIEWS[0];
  const requestedStatus = params.get("status");
  const status = requestedStatus === "all" ? "all" : MONEY_STATUSES[view.value].find((value) => value === requestedStatus) ?? "";
  const asking = Boolean(search || status);

  const question = useMemo(() => ({
    view: view.value, ...(search ? {search: search.words, searchBy: search.by} : {}), ...(status ? {status} : {}),
  }), [search, status, view.value]);
  const toBatch = useCallback((result: {records: AdminMoneyRecord[]; nextCursor: string | null}) => {
    const now = Date.now();
    return {items: result.records.map((item) => ({...moneyRecord(view.value, item, now), day: moneyDay(item.date, now)})), nextCursor: result.nextCursor};
  }, [view.value]);
  const fetchRecords = useCallback(async (cursor?: string) => toBatch(await adminWorkspaceClientService.getMoneyRecords({...question, ...(cursor ? {cursor} : {})})), [question, toBatch]);
  const lastRecords = useCallback(() => {
    const last = adminWorkspaceClientService.getMoneyRecords.last(question);
    return last && toBatch(last);
  }, [question, toBatch]);
  const list = usePagedList<MoneyRecord & {day: string}>(asking ? fetchRecords : null, lastRecords);

  const hrefFor = (nextView: MoneyView, nextStatus = "") => {
    const next = new URLSearchParams({...(nextView === "payouts" ? {} : {view: nextView}), ...(nextStatus ? {status: nextStatus} : {})});
    return next.size > 0 ? `${pathname}?${next}` : pathname;
  };
  const changeSearch = (next: AdminSearch | null) => {
    remembered.search = next;
    list.firstPage();
    setSearch(next);
  };
  const top = topWords(checked?.problems);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <OrangeTop
        label="Payouts & refunds"
        title={top.title}
        text={top.text}
        action={asking && top.total > 0 ? {href: pathname, label: "See what to fix", onClick: () => changeSearch(null)} : null}
      />

      {problemsFailed && <LoadFailed text="LIA couldn’t check for failed or stuck payments. Check your connection and try again." onRetry={() => void reloadProblems()} />}
      {!asking && checked && top.total > 0 && <FixFirst problems={checked.problems} hrefFor={hrefFor} retryFor={retryFor} />}

      <section aria-labelledby="find-heading" className={`space-y-4 p-4 sm:p-5 ${requestCardClass}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="find-heading" className="text-lg font-semibold text-slate-900">Find a payment</h2>
          <Segments label="Payouts and refunds" options={VIEWS} value={view.value} onChange={(next) => { list.firstPage(); router.push(hrefFor(next), {scroll: false}); }} />
        </div>
        {/* The key empties the box when the button above clears the search. */}
        <AdminSearchForm key={search ? "searching" : "empty"} label={`Search ${view.people}`} fields={ORDER_SEARCH_FIELDS} value={search} busy={list.loading} onSearch={changeSearch} />
        <FilterTabs
          label="Filter by status"
          tabs={[{value: "all", label: "All"}, ...MONEY_STATUSES[view.value].map((value) => ({...MONEY_STATUS[value], value}))]}
          value={status}
          onChange={(next) => { list.firstPage(); router.replace(hrefFor(view.value, next === status ? "" : next), {scroll: false}); }}
        />
      </section>

      {asking ? (
        <AdminList
          list={list}
          people={view.people}
          rowKey={(record) => record.id}
          /* A search follows the orders, so its days can jump back and forth. */
          heading={search ? undefined : (record) => record.day}
          empty={{icon: CircleDollarSign, title: "Nothing found", text: search ? "Check the spelling, or choose another way to search or status." : "Choose another status, or All."}}
        >
          {(record) => <MoneyRow record={record} linked={can("orders")} dayKnown={!search} action={retryFor(record)} />}
        </AdminList>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
          <section aria-labelledby="newest-heading" className={`flex flex-col items-start p-5 sm:p-6 ${requestCardClass}`}>
            <h2 id="newest-heading" className="text-lg font-semibold text-slate-900">{view.newest}</h2>
            <p className="mb-4 mt-1 text-sm text-slate-600">{view.text}</p>
            <Link href={hrefFor(view.value, "all")} scroll={false} className={`mt-auto inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}>Show them</Link>
          </section>
          <FinanceTotals />
        </div>
      )}
      {dialog}
    </div>
  );
}
