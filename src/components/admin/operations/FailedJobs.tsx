"use client";

import {useState} from "react";
import Link from "next/link";
import {CheckCircle, CircleDollarSign, Mail, RotateCcw, UserX, type LucideIcon} from "lucide-react";
import {canRetry, RetryDialog} from "@/components/admin/operations/RetryDialog";
import {focusRing} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {withoutSitePrefix} from "@/config/sites";
import type {AdminOperationsOverview} from "@/types/adminWorkspace";
import {listPage} from "@/utils/listPage";
import {formatOrderDate} from "@/utils/orderDisplay";

type FailedJob = AdminOperationsOverview["failedJobs"][number];

const PAGE_SIZE = 15;
const TYPES: Record<string, {title: string; icon: LucideIcon}> = {
  transfer: {title: "Payout to a store or driver", icon: CircleDollarSign},
  refund: {title: "Refund to a customer", icon: RotateCcw},
  email: {title: "Email", icon: Mail},
  deletion: {title: "Account deletion", icon: UserX},
};
const smallButton = `inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`;

interface FailedJobsProps {
  jobs: FailedJob[];
  writable: boolean;
  onRetried: () => Promise<void>;
}

/** Payouts, refunds, emails and deletions that LIA gave up on. */
export function FailedJobs({jobs, writable, onRetried}: FailedJobsProps) {
  const [requestedPage, setRequestedPage] = useState(1);
  const [selected, setSelected] = useState<FailedJob | null>(null);
  const [retried, setRetried] = useState<string[]>([]);
  const current = listPage(jobs, requestedPage, PAGE_SIZE);

  return (
    <section aria-labelledby="failed-heading" className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <h2 id="failed-heading" className="scroll-mt-24 text-lg font-semibold text-slate-900">Failed tasks</h2>
      <p className="mt-0.5 text-sm text-slate-600">Payouts, refunds, emails and deletions that didn’t finish</p>
      {jobs.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-green-700"><CheckCircle aria-hidden="true" className="h-5 w-5" /> Nothing has failed</p>
      ) : (
        <>
          <ul className="mt-2 divide-y divide-slate-100">
            {current.items.map((job) => {
              const type = TYPES[job.type];
              const Icon = type?.icon ?? RotateCcw;
              return (
                <li key={`${job.type}-${job.id}`} className="flex flex-wrap items-start gap-3 py-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-700"><Icon aria-hidden="true" className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="text-sm font-semibold text-slate-900">{type?.title ?? job.title}</p>
                    <p className="mt-0.5 break-words text-sm text-slate-600">{job.error || "No reason was recorded."}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {job.updatedAt && formatOrderDate(new Date(job.updatedAt))}
                      {job.updatedAt && job.orderId && " · "}
                      {job.orderId && <Link href={`/orders/${job.orderId}`} className={`rounded font-medium text-orange-700 hover:text-orange-800 ${focusRing}`}>View order</Link>}
                    </p>
                  </div>
                  {job.type === "deletion" ? (
                    <Link href={withoutSitePrefix(job.href)} className={smallButton}>Review</Link>
                  ) : retried.includes(job.id) ? (
                    <p className="flex h-10 items-center gap-1.5 text-sm font-medium text-green-700"><CheckCircle aria-hidden="true" className="h-4 w-4" /> Will be retried</p>
                  ) : writable && canRetry(job.type) && (
                    <button type="button" onClick={() => setSelected(job)} className={smallButton}><RotateCcw aria-hidden="true" className="h-4 w-4" /> Try again</button>
                  )}
                </li>
              );
            })}
          </ul>
          {jobs.length > PAGE_SIZE && (
            <StorePagination label="Failed task pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={jobs.length} hasNext={current.hasNext} disabled={false} onPrevious={() => setRequestedPage(current.page - 1)} onNext={() => setRequestedPage(current.page + 1)} />
          )}
        </>
      )}
      {selected && (
        <RetryDialog
          job={selected}
          onClose={() => setSelected(null)}
          onRetried={(id) => {
            /* Payouts and refunds stay in this list until their next run. */
            setRetried((ids) => [...ids, id]);
            setSelected(null);
            void onRetried();
          }}
        />
      )}
    </section>
  );
}
