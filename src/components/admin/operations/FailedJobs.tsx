"use client";

import {useState} from "react";
import Link from "next/link";
import {CheckCircle, CircleDollarSign, LoaderCircle, Mail, RotateCcw, UserX, type LucideIcon} from "lucide-react";
import {StoreDialog} from "@/components/store/StoreDialog";
import {focusRing} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {withoutAdminPrefix} from "@/config/adminSite";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminOperationsOverview} from "@/types/adminWorkspace";
import {listPage} from "@/utils/listPage";
import {formatOrderDate} from "@/utils/orderDisplay";

type FailedJob = AdminOperationsOverview["failedJobs"][number];

const PAGE_SIZE = 15;
const TYPES: Record<string, {title: string; icon: LucideIcon; retry?: string}> = {
  transfer: {title: "Payout to a store or driver", icon: CircleDollarSign, retry: "LIA will try to send this payout again at its next scheduled run. The usual protection against paying twice still applies."},
  refund: {title: "Refund to a customer", icon: RotateCcw, retry: "LIA will try to send this refund again at its next scheduled run. The usual protection against paying twice still applies."},
  email: {title: "Email", icon: Mail, retry: "LIA will try to send this email again within 15 minutes."},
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = listPage(jobs, requestedPage, PAGE_SIZE);

  const retry = async () => {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      await adminWorkspaceClientService.retryFailedJob(selected.type, selected.id, "Administrator requested recovery after reviewing the failure.");
      /* Payouts and refunds stay in this list until their next run. */
      setRetried((ids) => [...ids, selected.id]);
      setSelected(null);
      await onRetried();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "This could not be retried. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="failed-heading" className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
      <h2 id="failed-heading" className="text-base font-semibold text-slate-900">Failed tasks</h2>
      <p className="mt-0.5 text-sm text-slate-500">Payouts, refunds, emails and deletions that didn’t finish</p>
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
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-700"><Icon aria-hidden="true" className="h-5 w-5" /></span>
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
                    <Link href={withoutAdminPrefix(job.href)} className={smallButton}>Review</Link>
                  ) : retried.includes(job.id) ? (
                    <p className="flex h-10 items-center gap-1.5 text-sm font-medium text-green-700"><CheckCircle aria-hidden="true" className="h-4 w-4" /> Will be retried</p>
                  ) : writable && type?.retry && (
                    <button type="button" onClick={() => { setError(""); setSelected(job); }} className={smallButton}><RotateCcw aria-hidden="true" className="h-4 w-4" /> Try again</button>
                  )}
                </li>
              );
            })}
          </ul>
          {jobs.length > PAGE_SIZE && (
            <StorePagination label="Failed task pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={jobs.length} hasNext={current.hasNext} disabled={busy} onPrevious={() => setRequestedPage(current.page - 1)} onNext={() => setRequestedPage(current.page + 1)} />
          )}
        </>
      )}
      {selected && (
        <StoreDialog
          title="Try this again?"
          icon={<RotateCcw aria-hidden="true" className="h-5 w-5" />}
          onClose={() => { if (!busy) setSelected(null); }}
          actions={
            <>
              <button data-admin-read-action type="button" disabled={busy} onClick={() => setSelected(null)} className={`${smallButton} !h-11 disabled:opacity-60`}>Cancel</button>
              <button type="button" disabled={busy} onClick={() => void retry()} className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>
                {busy && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Try again
              </button>
            </>
          }
        >
          <p>{TYPES[selected.type]?.retry}</p>
          {error && <p role="alert" className="mt-3 font-medium text-red-700">{error}</p>}
        </StoreDialog>
      )}
    </section>
  );
}
