"use client";

import {useRef, useState, type FormEvent} from "react";
import {AlertTriangle, CalendarCheck, CheckCircle, Download, LoaderCircle} from "lucide-react";
import {cardClass} from "@/components/admin/revenue/RevenueParts";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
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
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 py-4 sm:px-5">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-900">{reportDayLabel(day.date)}</p>
        <p className="mt-0.5 text-sm text-slate-600">
          {day.orderCount === 0 ? "No orders" : `${day.orderCount} ${day.orderCount === 1 ? "order" : "orders"} · Customers paid ${formatCents(day.totals.customerPayments)} · LIA’s share ${formatCents(day.totals.platformRevenue)}`}
        </p>
        {!day.reconciled && <p className="mt-0.5 text-xs text-slate-500">Stores and drivers should get {formatCents(day.expectedTransfers)} and got {formatCents(day.totals.transfersCompleted)}</p>}
      </div>
      <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${day.reconciled ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-900"}`}>{dayResult(day)}</span>
    </div>
  );
}

/** Compares what each day's orders should pay out with what LIA really sent. */
export function DailyCheck({writable}: {writable: boolean}) {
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

  if (!loaded) return failed ? (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
      <p className="text-sm font-medium text-red-800">The daily checks didn’t load. Check your connection and try again.</p>
      <button data-admin-read-action type="button" onClick={() => void reload()} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
    </div>
  ) : <div role="status" aria-label="Loading daily checks" className="h-96 animate-pulse rounded-2xl bg-slate-200/50" />;

  return (
    <div className="space-y-5">
      <section aria-labelledby="check-heading" className={`${cardClass} p-5 sm:p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 basis-60">
            <h2 id="check-heading" className="text-base font-semibold text-slate-900">Did stores and drivers get the right amount?</h2>
            <p className="mt-0.5 text-sm text-slate-500">LIA checks the day before every morning. Days follow UTC time, so an evening order can count on the next day.</p>
          </div>
          {days.length > 0 && <button data-admin-read-action type="button" onClick={download} className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}><Download aria-hidden="true" className="h-4 w-4" /> Download</button>}
        </div>
        {writable && (
          <form noValidate onSubmit={(event) => void check(event)} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="block min-w-0 text-sm font-medium text-slate-700 sm:w-56">
              Check a day again
              <input type="date" value={date} max={loaded.lastDay} onChange={(event) => { setChosenDate(event.target.value); setError(""); }} aria-describedby={error ? "check-error" : undefined} aria-invalid={error ? true : undefined} className={`${inputClass} mt-1.5`} />
            </label>
            <button type="submit" disabled={checking} className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 sm:h-11 ${focusRing}`}>
              {checking && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Check day
            </button>
          </form>
        )}
        {error && <p id="check-error" role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p>}
        {checked && <div role="status" className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50"><DayRow day={checked} /></div>}
      </section>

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
      <div ref={topRef} className="scroll-mt-20 space-y-5 md:scroll-mt-20">
        {current.items.length > 0 ? (
          <ul className={`divide-y divide-slate-100 ${cardClass}`}>{current.items.map((day) => <li key={day.id}><DayRow day={day} /></li>)}</ul>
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
    </div>
  );
}
