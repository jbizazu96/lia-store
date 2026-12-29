"use client";

import Link from "next/link";
import {usePathname, useSearchParams} from "next/navigation";
import {DailyCheck} from "@/components/admin/revenue/DailyCheck";
import {RevenueSummary} from "@/components/admin/revenue/RevenueSummary";
import {StoreRevenueList} from "@/components/admin/revenue/StoreRevenueList";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";

const TABS = [
  {value: "summary", label: "Summary"},
  {value: "stores", label: "By store"},
  {value: "days", label: "Daily check"},
];
const loadReport = () => adminWorkspaceClientService.getLiaFinanceReport();

export function AdminRevenueView() {
  const pathname = usePathname();
  const requested = useSearchParams().get("tab");
  const active = TABS.find(({value}) => value === requested)?.value ?? "summary";
  const writable = useAdminAccess().canWrite("finance");
  const {application: report, failed, reload} = useApplicationReview(loadReport);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Platform revenue</h1>
        <p className="mt-1 text-sm text-slate-500">What LIA earns from finished orders, since the first one</p>
      </header>
      <nav aria-label="Revenue sections" className="-mx-4 overflow-x-auto border-b border-slate-200 px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        <ul className="flex gap-1">
          {TABS.map(({value, label}) => (
            <li key={value}>
              <Link href={value === "summary" ? pathname : `${pathname}?tab=${value}`} scroll={false} aria-current={value === active ? "page" : undefined} className={`flex h-12 items-center whitespace-nowrap border-b-2 px-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:px-4 ${value === active ? "border-orange-600 text-orange-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}>{label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      {active === "days" ? <DailyCheck writable={writable} /> : report ? (
        active === "stores" ? <StoreRevenueList stores={report.stores ?? []} /> : <RevenueSummary report={report} />
      ) : failed ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">The revenue didn’t load. Check your connection and try again.</p>
          <button data-admin-read-action type="button" onClick={() => void reload()} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
        </div>
      ) : (
        <div role="status" aria-label="Loading revenue" className="grid animate-pulse gap-4 lg:grid-cols-2 lg:gap-5">
          <div className="h-80 rounded-2xl bg-slate-200/70" /><div className="h-80 rounded-2xl bg-slate-200/50" />
        </div>
      )}
    </div>
  );
}
