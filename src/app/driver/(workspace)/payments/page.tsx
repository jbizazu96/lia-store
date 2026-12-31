"use client";

import {DriverEarningsView} from "@/components/driver/earnings/DriverEarningsView";
import {PageContentSkeleton} from "@/components/ui/PageContentSkeleton";
import {useDriverEarnings} from "@/hooks/useDriverEarnings";

export default function DriverEarningsPage() {
  const {shown, failed, loading, showWeek, retry} = useDriverEarnings();

  if (shown) {
    return <DriverEarningsView earnings={shown.earnings} weeksBack={shown.weeksBack} loading={loading} failed={failed} onWeek={showWeek} onRetry={retry} />;
  }
  if (!failed) return <PageContentSkeleton cards={4} rows={5} />;
  return (
    <section role="alert" className="mx-auto max-w-xl rounded-2xl border border-slate-200/80 bg-white p-8 text-center">
      <h1 className="text-xl font-bold text-slate-900">We couldn’t load your earnings</h1>
      <p className="mt-2 text-sm text-slate-600">Check your internet and try again.</p>
      <button type="button" onClick={retry} className="mt-5 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700">Try again</button>
    </section>
  );
}
