"use client";

import {useEffect, useRef, useState} from "react";
import {AlertCircle, Download} from "lucide-react";
import {StoreAnalyticsView} from "@/components/store/analytics/StoreAnalyticsView";
import {PageContentSkeleton} from "@/components/ui/PageContentSkeleton";
import {useStoreWording} from "@/hooks/useStoreWording";
import {startStorePerformanceTrace} from "@/services/performance/storePerformanceService";
import {lastStorePage, storeWorkspaceClientService, type StoreAnalytics, type StoreAnalyticsPeriod} from "@/services/store/storeWorkspaceClientService";
import {formatPeriodRange} from "@/utils/storeAnalyticsChart";
import {unsettledOrderAmount} from "@/utils/storeEarnings";

const PERIODS: Array<{value: StoreAnalyticsPeriod; label: string}> = [
  {value: "week", label: "Week"},
  {value: "month", label: "Month"},
  {value: "year", label: "Year"},
];
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2";

export default function AnalyticsPage() {
  const wording = useStoreWording();
  const [period, setPeriod] = useState<StoreAnalyticsPeriod>("week");
  /* The last report that loaded. It can be for another period while a new one loads or fails. */
  const [report, setReport] = useState<StoreAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{title: string; message: string} | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const fetchAnalytics = async () => {
      const currentRequest = ++requestId.current;
      const trace = startStorePerformanceTrace("store_analytics_ready");
      let result = "complete";
      try {
        /* The report from last time stays on the page while a newer one loads. */
        const last = lastStorePage.analytics(period);
        if (last) setReport(last);
        setLoading(!last);
        setError(null);
        const response = await storeWorkspaceClientService.getAnalytics(period, reloadKey > 0);
        if (currentRequest !== requestId.current) return;
        setReport(response);
      } catch (loadError) {
        if (currentRequest !== requestId.current) return;
        result = "error";
        console.error("Error fetching analytics:", loadError);
        const code = typeof loadError === "object" && loadError !== null && "code" in loadError ? String(loadError.code) : "";
        setError(!navigator.onLine
          ? {title: "You’re offline", message: "Connect to the internet to load your analytics."}
          : code.includes("permission-denied")
            ? {title: "Analytics access unavailable", message: `Your ${wording.business} account does not currently have permission to view analytics.`}
            : {title: "Analytics could not be loaded", message: "Something went wrong on our side. Please try again."});
      } finally {
        trace.stop({result, period});
        if (currentRequest === requestId.current) setLoading(false);
      }
    };

    void fetchAnalytics();
  }, [period, reloadKey, wording]);

  const retry = () => setReloadKey((key) => key + 1);

  if (!report) {
    if (!error) return <PageContentSkeleton />;
    return (
      <section role="alert" className="mx-auto max-w-7xl rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
        <AlertCircle aria-hidden="true" className="mx-auto h-12 w-12 text-slate-300" />
        <h2 className="mt-4 font-semibold text-slate-900">{error.title}</h2>
        <p className="mt-1 text-sm text-slate-600">{error.message}</p>
        <button type="button" onClick={retry} className={`mt-5 min-h-11 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 ${focusRing}`}>Try again</button>
      </section>
    );
  }

  const exportAnalytics = () => {
    const rows = [
      ["Metric", "Value"],
      ["Period", report.period],
      ["Timezone", report.timeZone],
      ["Period start", report.periodStart],
      ["Period end", report.periodEnd],
      ["Paid orders", report.totalOrders],
      ["Completed orders", report.completedOrders],
      ["Cancelled orders", report.cancelledOrders],
      ["Open orders", report.openOrders],
      [`Gross ${wording.merchandiseSales}`, report.grossMerchandiseSales.toFixed(2)],
      [`Refunded ${wording.merchandise}`, report.refundedMerchandise.toFixed(2)],
      [`Net ${wording.merchandiseSales}`, report.netMerchandiseSales.toFixed(2)],
      ["Sales tax", report.salesTax.toFixed(2)],
      ["Refunded sales tax", report.refundedSalesTax.toFixed(2)],
      ["Net sales tax", report.netSalesTax.toFixed(2)],
      ["LIA commission", report.storeCommission.toFixed(2)],
      ["Orders not settled yet", unsettledOrderAmount(report).toFixed(2)],
      [`Gross ${wording.business} earnings`, report.grossStoreEarnings.toFixed(2)],
      [`${wording.Business} refund impact`, report.storeRefundImpact.toFixed(2)],
      [`Net ${wording.business} earnings`, report.netStoreEarnings.toFixed(2)],
      ["Completed payouts", report.completedPayouts.toFixed(2)],
      ["Customer refunds", report.customerRefundTotal.toFixed(2)],
      ["Completed refunds", report.refundCount],
      [`Average net ${wording.merchandise} per paid order`, report.averageOrderValue.toFixed(2)],
      ["Customers", report.totalCustomers],
      ...report.orderSeries.map((entry) => [`Orders ${entry.label}`, entry.value]),
      ...report.topProducts.map((product) => [`Units ordered ${product.name}`, product.sales]),
    ];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], {type: "text/csv;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = `store-analytics-${report.period}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const city = (report.timeZone.split("/").pop() ?? report.timeZone).replaceAll("_", " ");

  return (
    <div className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Analytics</h1>
          <p className="mt-1 text-sm text-slate-500">{formatPeriodRange(report.periodStart, report.periodEnd, report.timeZone)} · {city} time</p>
        </div>
        <div className="flex gap-2">
          <div role="group" aria-label="Period" className="flex h-11 flex-1 rounded-xl bg-slate-200/70 p-1 sm:flex-none">
            {PERIODS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={period === option.value}
                onClick={() => setPeriod(option.value)}
                className={`flex-1 rounded-lg px-4 text-sm font-semibold transition-colors ${focusRing} ${period === option.value ? "bg-white text-orange-700 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={exportAnalytics} disabled={loading} aria-label="Export" title="Download this report as a CSV file" className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 sm:px-4 ${focusRing}`}>
            <Download aria-hidden="true" className="h-4 w-4" /> <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p><span className="font-semibold">{error.title}.</span> {report.period === period ? "These are the last numbers we loaded." : `You’re still seeing this ${report.period}.`}</p>
          <button type="button" onClick={retry} className="min-h-11 rounded-xl bg-white px-4 font-semibold outline-none hover:bg-red-100 focus-visible:ring-2 focus-visible:ring-red-500">Try again</button>
        </div>
      )}

      <p role="status" className="sr-only">{loading ? "Loading report" : ""}</p>
      <div aria-busy={loading} className={`transition-opacity ${loading ? "opacity-50" : ""}`}>
        <StoreAnalyticsView report={report} wording={wording} />
      </div>
    </div>
  );
}
