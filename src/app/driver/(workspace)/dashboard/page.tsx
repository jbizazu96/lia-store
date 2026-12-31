"use client";

import {DriverHomeView} from "@/components/driver/home/DriverHomeView";
import {PageContentSkeleton} from "@/components/ui/PageContentSkeleton";
import {useDriverHome} from "@/hooks/useDriverHome";

export default function DriverHomePage() {
  const {summary, payments, failed, paymentsFailed, reload} = useDriverHome();

  if (summary) return <DriverHomeView summary={summary} payments={payments} paymentsFailed={paymentsFailed} onRetry={reload} />;
  if (!failed) return <PageContentSkeleton />;
  return (
    <section role="alert" className="mx-auto max-w-xl rounded-2xl border border-slate-200/80 bg-white p-8 text-center">
      <h1 className="text-xl font-bold text-slate-900">We couldn’t load your Home</h1>
      <p className="mt-2 text-sm text-slate-600">Check your internet and try again.</p>
      <button type="button" onClick={reload} className="mt-5 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700">Try again</button>
    </section>
  );
}
