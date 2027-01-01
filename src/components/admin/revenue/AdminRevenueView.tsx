"use client";

import {useCallback, useState, type ReactNode} from "react";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {LoadFailed} from "@/components/admin/requests/RequestParts";
import {DailyCheck} from "@/components/admin/revenue/DailyCheck";
import {RevenueSummary} from "@/components/admin/revenue/RevenueSummary";
import {StoreRevenueList} from "@/components/admin/revenue/StoreRevenueList";
import {Segments} from "@/components/admin/Segments";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import {formatCents} from "@/utils/adminOrders";

const TABS = [
  {value: "summary", label: "Summary"},
  {value: "stores", label: "By store"},
  {value: "days", label: "Daily check"},
];
/* Every order in the period is read, so the page opens with the last 30 days. */
const PERIODS = [
  {value: "30", label: "30 days", text: "in the last 30 days"},
  {value: "90", label: "90 days", text: "in the last 90 days"},
  {value: "365", label: "1 year", text: "in the last year"},
  {value: "0", label: "Since the start", text: "since the start"},
];

interface ReportProps {
  byStore: boolean;
  period: typeof PERIODS[number];
  onPeriod: (period: typeof PERIODS[number]) => void;
  /** The choice between the page's parts. */
  children: ReactNode;
}

/** What LIA kept in a period, for everything together or for each store. */
function RevenueReport({byStore, period, onPeriod, children}: ReportProps) {
  const loadReport = useCallback(async () => ({period: period.value, report: await adminWorkspaceClientService.getLiaFinanceReport(Number(period.value))}), [period]);
  const lastReport = useCallback(() => {
    const last = adminWorkspaceClientService.getLiaFinanceReport.last(Number(period.value));
    return last && {period: period.value, report: last};
  }, [period]);
  const {application: loaded, failed, reload} = useApplicationReview(loadReport, lastReport);
  const report = loaded?.period === period.value ? loaded.report : null;
  const orders = report?.window.allocationCount ?? 0;
  const kept = report?.revenue.netPlatformRevenue ?? 0;

  return (
    <>
      <OrangeTop
        label="LIA revenue"
        title={!report ? "What LIA keeps" : kept < 0 ? `LIA lost ${formatCents(-kept)}` : `LIA kept ${formatCents(kept)}`}
        text={!report ? `From finished orders ${period.text}.` : orders === 0 ? `No finished orders ${period.text}.` : `From ${orders.toLocaleString("en-US")} finished ${orders === 1 ? "order" : "orders"} ${period.text}.`}
      />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {children}
        <FilterTabs label="Choose the period" tabs={PERIODS} value={period.value} onChange={(value) => onPeriod(PERIODS.find((item) => item.value === value) ?? PERIODS[0])} />
      </div>
      {failed && <LoadFailed text={report ? "This page couldn’t refresh, so it may be out of date." : "The revenue didn’t load. Check your connection and try again."} onRetry={() => void reload()} />}
      {report ? (
        byStore ? <StoreRevenueList stores={report.stores ?? []} /> : <RevenueSummary report={report} />
      ) : !failed && (
        <div role="status" aria-label="Loading revenue" className="grid animate-pulse gap-4 motion-reduce:animate-none lg:grid-cols-5 lg:gap-5">
          <div className="h-96 rounded-3xl bg-slate-200/70 lg:col-span-3" /><div className="h-72 rounded-3xl bg-slate-200/50 lg:col-span-2" />
        </div>
      )}
    </>
  );
}

export function AdminRevenueView() {
  const router = useRouter();
  const pathname = usePathname();
  const requested = useSearchParams().get("tab");
  const active = TABS.find(({value}) => value === requested)?.value ?? "summary";
  const writable = useAdminAccess().canWrite("finance");
  const [period, setPeriod] = useState(PERIODS[0]);
  const parts = <Segments label="Revenue sections" options={TABS} value={active} onChange={(value) => router.push(value === "summary" ? pathname : `${pathname}?tab=${value}`, {scroll: false})} />;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {active === "days"
        ? <DailyCheck writable={writable}>{parts}</DailyCheck>
        : <RevenueReport byStore={active === "stores"} period={period} onPeriod={setPeriod}>{parts}</RevenueReport>}
    </div>
  );
}
