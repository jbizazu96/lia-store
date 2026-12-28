"use client";

import {useRef} from "react";
import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {StorePagination} from "@/components/store/StorePagination";
import {PayoutList} from "@/components/store/earnings/PayoutList";
import {PageContentSkeleton} from "@/components/ui/PageContentSkeleton";
import {STORE_PAYOUTS_PAGE_SIZE, useStorePayouts} from "@/hooks/useStorePayouts";
import {useStoreWording} from "@/hooks/useStoreWording";

export default function StorePayoutHistoryPage() {
  const wording = useStoreWording();
  const {payouts, page, hasNext, loading, failedPage, loadPage} = useStorePayouts();
  const topRef = useRef<HTMLDivElement>(null);

  const changePage = async (targetPage: number) => {
    await loadPage(targetPage);
    topRef.current?.scrollIntoView({block: "start"});
  };

  if (loading && payouts.length === 0) return <PageContentSkeleton />;

  return (
    <div ref={topRef} className="mx-auto max-w-4xl scroll-mt-20 md:scroll-mt-8 space-y-5">
      <header>
        <Link href="/store/earnings" className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 outline-none transition-colors hover:text-orange-700 focus-visible:ring-2 focus-visible:ring-orange-500">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Earnings
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">Payouts</h1>
        <p className="mt-1 text-sm text-slate-500">Every payout to your {wording.business}, newest first.</p>
      </header>

      {failedPage !== null && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          <p>Payouts could not be loaded.</p>
          <button type="button" onClick={() => void changePage(failedPage)} className="min-h-11 rounded-xl bg-white px-4 font-semibold outline-none hover:bg-red-100 focus-visible:ring-2 focus-visible:ring-red-500">Try again</button>
        </div>
      )}

      {(payouts.length > 0 || failedPage === null) && (
        <section aria-label="Payouts" aria-busy={loading} className={`rounded-2xl border border-slate-200/80 bg-white p-2 transition-opacity sm:p-3 ${loading ? "opacity-50" : ""}`}>
          <PayoutList payouts={payouts} />
        </section>
      )}

      {payouts.length > 0 && (page > 1 || hasNext) && (
        <StorePagination
          label="Payout pages"
          page={page}
          pageSize={STORE_PAYOUTS_PAGE_SIZE}
          visibleCount={payouts.length}
          totalCount={hasNext ? null : (page - 1) * STORE_PAYOUTS_PAGE_SIZE + payouts.length}
          hasNext={hasNext}
          disabled={loading}
          onPrevious={() => void changePage(page - 1)}
          onNext={() => void changePage(page + 1)}
        />
      )}
    </div>
  );
}
