"use client";

import {useEffect, useState} from "react";
import {AlertCircle} from "lucide-react";
import {StoreEarningsView} from "@/components/store/earnings/StoreEarningsView";
import {PageContentSkeleton} from "@/components/ui/PageContentSkeleton";
import {useStoreWording} from "@/hooks/useStoreWording";
import {startStorePerformanceTrace} from "@/services/performance/storePerformanceService";
import {lastStorePage, storeWorkspaceClientService, type StoreEarnings} from "@/services/store/storeWorkspaceClientService";
import {unsettledOrderAmount} from "@/utils/storeEarnings";

export default function EarningsPage() {
  const wording = useStoreWording();
  const [earnings, setEarnings] = useState<StoreEarnings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{title: string; message: string} | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      const trace = startStorePerformanceTrace("store_financials_ready");
      let result = "complete";
      try {
        /* The amounts from last time stay on the page while newer ones load. */
        const last = lastStorePage.earnings();
        if (last) setEarnings(last.earnings);
        setLoading(!last);
        setError(null);
        const financials = await storeWorkspaceClientService.getFinancials(reloadKey > 0);
        setEarnings(financials.earnings);
      } catch (loadError) {
        result = "error";
        console.error("Error fetching earnings:", loadError);
        const code = typeof loadError === "object" && loadError !== null && "code" in loadError ? String(loadError.code) : "";
        setError(!navigator.onLine
          ? {title: "You’re offline", message: "Connect to the internet to load your earnings."}
          : code.includes("permission-denied")
            ? {title: "Earnings access unavailable", message: `Your ${wording.business} account does not currently have permission to view financial data.`}
            : {title: "Earnings could not be loaded", message: "Something went wrong on our side. Your money is not affected. Please try again."});
      } finally {
        trace.stop({result});
        setLoading(false);
      }
    };

    void fetchData();
  }, [reloadKey, wording]);

  if (loading) return <PageContentSkeleton />;

  if (error || !earnings) {
    return (
      <section role="alert" className="mx-auto max-w-7xl rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
        <AlertCircle aria-hidden="true" className="mx-auto h-12 w-12 text-slate-300" />
        <h2 className="mt-4 font-semibold text-slate-900">{error?.title ?? "Earnings could not be loaded"}</h2>
        <p className="mt-1 text-sm text-slate-600">{error?.message}</p>
        <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-5 min-h-11 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white outline-none transition-colors hover:bg-orange-700 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2">Try again</button>
      </section>
    );
  }

  const exportEarnings = () => {
    const rows = [
      ["Metric", "USD"],
      ["Timezone", earnings.timeZone],
      [`Gross ${wording.merchandiseSales}`, earnings.grossMerchandiseSales.toFixed(2)],
      [`Sales tax passed to ${wording.business}`, earnings.salesTax.toFixed(2)],
      ["Orders not settled yet", unsettledOrderAmount(earnings).toFixed(2)],
      ["LIA commission", earnings.storeCommission.toFixed(2)],
      [`Gross ${wording.business} earnings`, earnings.grossStoreEarnings.toFixed(2)],
      ["Completed refund deductions", earnings.refundDeductions.toFixed(2)],
      ["Net lifetime earnings", earnings.totalEarnings.toFixed(2)],
      ["Pending LIA transfers", earnings.pendingBalance.toFixed(2)],
      ["Stripe available balance", earnings.availableBalance?.toFixed(2) ?? "Unavailable"],
      ["Stripe pending balance", earnings.stripePendingBalance?.toFixed(2) ?? "Unavailable"],
      ["Current calendar week earnings", earnings.weeklyEarnings.toFixed(2)],
      ["Current calendar month earnings", earnings.monthlyEarnings.toFixed(2)],
    ];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], {type: "text/csv;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = "store-earnings.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return <StoreEarningsView earnings={earnings} wording={wording} onExport={exportEarnings} />;
}
