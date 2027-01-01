"use client";

import {useCallback, useRef, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {Bike, ChevronRight, Store, UserRound, UserX} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useListBatches} from "@/hooks/useListBatches";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminAccountDeletionRequestCounts, AdminAccountDeletionRequestListItem} from "@/types/adminWorkspace";
import {DELETION_EFFECTS, DELETION_STATUSES, deletionReason, deletionStatusFrom} from "@/utils/accountDeletions";
import {listPage} from "@/utils/listPage";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const PAGE_SIZE = 15;
const ICONS = {customer: UserRound, store: Store, driver: Bike};

function DeletionRow({request, href}: {request: AdminAccountDeletionRequestListItem; href: string}) {
  const Icon = ICONS[request.ownerType] ?? UserRound;

  return (
    <Link href={href} className="group flex items-center gap-3 px-4 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Icon aria-hidden="true" className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-slate-900">{DELETION_EFFECTS[request.ownerType]?.account ?? "Account"}</span>
        <span className="mt-0.5 block break-words text-sm text-slate-600">{deletionReason(request.reasonCode)}</span>
        <span className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500">
          {request.requestedAt && <span>Asked {formatOrderDateOnly(new Date(request.requestedAt))}</span>}
          {request.status === "approved" && request.scheduledDeletionAt && <span className="font-medium text-blue-800">Deletes {formatOrderDateOnly(new Date(request.scheduledDeletionAt))}</span>}
        </span>
      </span>
      <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
    </Link>
  );
}

/** Everyone who asked LIA to delete their account, by status. */
export function AdminDeletionsView() {
  const router = useRouter();
  const pathname = usePathname();
  const status = deletionStatusFrom(useSearchParams().get("status")) ?? "pending_review";
  const [requestedPage, setRequestedPage] = useState(1);
  const [counts, setCounts] = useState<AdminAccountDeletionRequestCounts | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const toBatch = useCallback((result: {requests: AdminAccountDeletionRequestListItem[]; counts: AdminAccountDeletionRequestCounts; nextCursor: string | null}) => {
    setCounts(result.counts);
    return {items: result.requests, nextCursor: result.nextCursor};
  }, []);
  const {items: requests, loading, failed, hasMore, loadMore, reload} = useListBatches(
    useCallback(async (cursor?: string) => toBatch(await adminWorkspaceClientService.getAccountDeletionRequests(status, cursor)), [status, toBatch]),
    useCallback(() => {
      const last = adminWorkspaceClientService.getAccountDeletionRequests.last(status);
      return last && toBatch(last);
    }, [status, toBatch]),
  );
  const current = listPage(requests, requestedPage, PAGE_SIZE);

  const setStatus = (next: string) => {
    setRequestedPage(1);
    router.replace(`${pathname}?status=${next}`, {scroll: false});
  };

  const goToPage = async (page: number) => {
    if (page * PAGE_SIZE > requests.length && hasMore && !await loadMore()) return;
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  /* The server doesn't count deleted accounts. */
  const tabs = DELETION_STATUSES.map((tab) => ({...tab, count: tab.value === "completed" ? undefined : counts?.[tab.value]}));

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Account deletions</h1>
        <p className="mt-1 text-sm text-slate-500">People who asked LIA to delete their account</p>
      </header>

      <FilterTabs label="Filter requests by status" tabs={tabs} value={status} onChange={setStatus} />

      <div ref={topRef} aria-busy={loading} className="scroll-mt-20 space-y-5 md:scroll-mt-20">
        {failed && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">The requests didn’t load. Check your connection and try again.</p>
            <button data-admin-read-action type="button" disabled={loading} onClick={() => void (requests.length > 0 && hasMore ? loadMore() : reload())} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50 ${focusRing}`}>Try again</button>
          </div>
        )}

        {loading && requests.length === 0 ? (
          <div role="status" aria-label="Loading requests" className="animate-pulse divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
            {Array.from({length: 4}, (_, index) => (
              <div key={index} className="flex items-center gap-4 px-5 py-5">
                <span className="h-11 w-11 rounded-xl bg-slate-100" />
                <span className="h-4 w-1/2 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : current.items.length > 0 ? (
          <ul className={`divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-opacity ${loading ? "opacity-60" : ""}`}>
            {current.items.map((request) => <li key={request.id}><DeletionRow request={request} href={`/deletion-requests/${request.id}?from=${status}`} /></li>)}
          </ul>
        ) : !failed && (
          <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><UserX aria-hidden="true" className="h-7 w-7" /></span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{DELETION_STATUSES.find(({value}) => value === status)?.empty}</h2>
            <p className="mt-1 text-sm text-slate-500">{status === "pending_review" ? "New requests will show up here." : "Choose another status to see more requests."}</p>
          </div>
        )}

        {(requests.length > PAGE_SIZE || (hasMore && requests.length > 0)) && (
          <StorePagination
            label="Request pages"
            page={current.page}
            pageSize={PAGE_SIZE}
            visibleCount={current.items.length}
            totalCount={hasMore ? null : requests.length}
            hasNext={current.hasNext || hasMore}
            disabled={loading}
            onPrevious={() => void goToPage(current.page - 1)}
            onNext={() => void goToPage(current.page + 1)}
          />
        )}
      </div>
    </div>
  );
}
