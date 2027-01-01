"use client";

import {useRef, useState, type FormEvent, type ReactNode} from "react";
import {AlertTriangle, CalendarCheck, CheckCircle, Download, LoaderCircle} from "lucide-react";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {LoadFailed, StatusPill} from "@/components/admin/requests/RequestParts";
import {cardClass} from "@/components/admin/revenue/RevenueParts";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {DateInput} from "@/components/ui/DateInput";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminDailyFinanceReport} from "@/types/adminWorkspace";
import {formatCents} from "@/utils/adminOrders";
import {listPage} from "@/utils/listPage";
import {dayResult, daysCsv, filterDays, lastFullDay, reportDayLabel, type DayFilter} from "@/utils/platformRevenue";

const PAGE_SIZE = 15;
const toDays = ({reports}: {reports: AdminDailyFinanceReport[]}) => ({days: reports, lastDay: lastFullDay(Date.now())});
const loadDays = async () => toDays(await adminWorkspaceClientService.getDailyFinanceReports());
const lastDays = () => {
  const last = adminWorkspaceClientService.getDailyFinanceReports.last();
  return last && toDays(last);
};

function DayRow({day}: {day: AdminDailyFinanceReport}) {
  return (
    <div className="flex items-start gap-3 px-4 py-4 sm:gap-4 sm:px-5">
      <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${day.reconciled ? "bg-green-50 text-green-700" : "bg-amber-100 text-amber-800"}`}>{day.reconciled ? <CheckCircle className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p className="font-semibold text-slate-900">{reportDayLabel(day.date)}</p>
          <StatusPill label={dayResult(day)} color={day.reconciled ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-900"} />
        </div>
        <p className="mt-1 text-sm text-slate-600">
          {day.orderCount === 0 ? "No orders" : `${day.orderCount} ${day.orderCount === 1 ? "order" : "orders"} · Customers paid ${formatCents(day.totals.customerPayments)} · LIA’s share ${formatCents(day.totals.platformRevenue)}`}
        </p>
        {!day.reconciled && <p className="mt-1 text-sm text-slate-900">Stores and drivers should get <span className="font-semibold tabular-nums">{formatCents(day.expectedTransfers)}</span> and got <span className="font-semibold tabular-nums">{formatCents(day.totals.transfersCompleted)}</span></p>}
      </div>
    </div>
  );
}

/** Compares what each day's orders should pay out with what LIA really sent. */
export function DailyCheck({writable, children}: {writable: boolean; children: ReactNode}) {
  const {application: loaded, failed, reload} = useApplicationReview(loadDays, lastDays);
  const [filter, setFilter] = useState<DayFilter>("orders");
  const [requestedPage, setRequestedPage] = useState(1);
  const [chosenDate, setChosenDate] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [checked, setChecked] = useState<AdminDailyFinanceReport | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const days = loaded?.days ?? [];
  const shown = filterDays(days, filter);
  const current = listPage(shown, requestedPage, PAGE_SIZE);
  const date = chosenDate || loaded?.lastDay || "";
  const toCheck = filterDays(days, "check").length;

  const goToPage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  const check = async (event: FormEvent) => {
    event.preventDefault();
    if (!loaded) return;
    setChecked(null);
    if (date > loaded.lastDay) {
      setError("Choose a day that is over.");
      return;
    }
    setError("");
    setChecking(true);
    try {
      setChecked((await adminWorkspaceClientService.runDailyFinancialReconciliation(date)).report);
      await reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "This day could not be checked. Please try again.");
    } finally {
      setChecking(false);
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([daysCsv(days)], {type: "text/csv;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = `lia-daily-check-${loaded?.lastDay}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const top = (
    <>
      <OrangeTop
        label="LIA revenue"
        title={!loaded ? "Daily check" : toCheck > 0 ? `${toCheck} ${toCheck === 1 ? "day doesn’t" : "days don’t"} match` : days.length > 0 ? "Every day matches" : "No days checked yet"}
        text="Every morning LIA compares what stores and drivers should get with what it sent them."
      />
      {children}
    </>
  );

  if (!loaded) return (
    <>
      {top}
      {failed
        ? <LoadFailed text="The daily checks didn’t load. Check your connection and try again." onRetry={() => void reload()} />
        : <div role="status" aria-label="Loading daily checks" className="h-96 animate-pulse rounded-3xl bg-slate-200/50 motion-reduce:animate-none" />}
    </>
  );

  return (
    <>
      {top}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div ref={topRef} className="min-w-0 scroll-mt-20 space-y-4">
          {days.length > 0 && (
            <FilterTabs
              label="Filter days"
              tabs={[
                {value: "orders", label: "With orders", count: filterDays(days, "orders").length},
                {value: "check", label: "Don’t match", count: toCheck, icon: AlertTriangle, color: "bg-amber-100 text-amber-900"},
                {value: "all", label: "All days", count: days.length},
              ]}
              value={filter}
              onChange={(value) => { setFilter(value as DayFilter); setRequestedPage(1); }}
            />
          )}
          {current.items.length > 0 ? (
            <ul className={`divide-y divide-slate-100 overflow-hidden ${cardClass}`}>{current.items.map((day) => <li key={day.id}><DayRow day={day} /></li>)}</ul>
          ) : (
            <div className={`${cardClass} px-6 py-14 text-center`}>
              <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${filter === "check" && days.length > 0 ? "bg-green-50 text-green-700" : "bg-orange-50 text-orange-600"}`}>{filter === "check" && days.length > 0 ? <CheckCircle aria-hidden="true" className="h-7 w-7" /> : <CalendarCheck aria-hidden="true" className="h-7 w-7" />}</span>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">{days.length === 0 ? "No days checked yet" : filter === "check" ? "Every day matches" : "No finished orders on these days"}</h2>
              <p className="mt-1 text-sm text-slate-500">{days.length === 0 ? "The first check runs tomorrow morning." : `The newest ${days.length} checked days are listed here.`}</p>
            </div>
          )}
          {shown.length > PAGE_SIZE && (
            <StorePagination label="Day pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={shown.length} hasNext={current.hasNext} disabled={false} onPrevious={() => goToPage(current.page - 1)} onNext={() => goToPage(current.page + 1)} />
          )}
        </div>

        <aside className={`${cardClass} p-5 sm:p-6 lg:sticky lg:top-20`}>
          <h2 className="text-lg font-semibold text-slate-900">{writable ? "Check a day again" : "About the days"}</h2>
          <p className="mt-1 text-sm text-slate-600">{writable && "Useful after a late payout arrived. "}Days follow UTC time, so an evening order can count on the next day.</p>
          {writable && (
            <form noValidate onSubmit={(event) => void check(event)} className="mt-4 space-y-3">
              <label className="block min-w-0 text-sm font-medium text-slate-700">
                Day
                <DateInput type="date" value={date} max={loaded.lastDay} onChange={(event) => { setChosenDate(event.target.value); setError(""); }} aria-describedby={error ? "check-error" : undefined} aria-invalid={error ? true : undefined} wrapperClassName="mt-1.5" className={inputClass} />
              </label>
              {error && <p id="check-error" role="alert" className="text-sm font-medium text-red-700">{error}</p>}
              <button type="submit" disabled={checking} className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>
                {checking && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Check day
              </button>
              {checked && (
                <p role="status" className={`rounded-xl px-3 py-2.5 text-sm font-medium ${checked.reconciled ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-900"}`}>{reportDayLabel(checked.date)}: {dayResult(checked)}</p>
              )}
            </form>
          )}
          {days.length > 0 && <button data-admin-read-action type="button" onClick={download} className={`mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}><Download aria-hidden="true" className="h-4 w-4" /> Download the days</button>}
        </aside>
      </div>
    </>
  );
}
