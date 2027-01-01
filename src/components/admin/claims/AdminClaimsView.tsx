"use client";

import {useCallback, useRef, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {RefreshCw, RotateCcw} from "lucide-react";
import {ClaimPanel} from "@/components/admin/claims/ClaimPanel";
import {ClaimStatusBadge} from "@/components/admin/claims/ClaimStatusBadge";
import {focusRing} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useListBatches} from "@/hooks/useListBatches";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import {listPage} from "@/utils/listPage";
import {displayOrderNumber, formatOrderDateOnly} from "@/utils/orderDisplay";
import {CLAIM_STATUSES, claimReasonLabel} from "@/utils/refundClaims";

const PAGE_SIZE = 15;
const FIRST_STATUS = "pending_review";
const secondaryButton = `inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 ${focusRing}`;

export function AdminClaimsView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const writable = useAdminAccess().canWrite("refunds");
  const requested = params.get("status");
  const status = requested === "all" ? "all" : CLAIM_STATUSES.find(({value}) => value === requested)?.value ?? FIRST_STATUS;
  const openedId = params.get("claim") ?? "";
  const [requestedPage, setRequestedPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const topRef = useRef<HTMLDivElement>(null);

  const toBatch = useCallback(({claims: items, counts: {pending_review, approved, rejected}, nextCursor}: Awaited<ReturnType<typeof adminWorkspaceClientService.getRefundClaims>>) => {
    setCounts({pending_review, approved, rejected, all: pending_review + approved + rejected});
    return {items, nextCursor};
  }, []);
  const {items: claims, loading, failed, hasMore, loadMore, reload} = useListBatches(
    useCallback(async (cursor?: string) => toBatch(await adminWorkspaceClientService.getRefundClaims(status, cursor)), [status, toBatch]),
    useCallback(() => {
      const last = adminWorkspaceClientService.getRefundClaims.last(status);
      return last && toBatch(last);
    }, [status, toBatch]),
  );

  const current = listPage(claims, requestedPage, PAGE_SIZE);
  /* Wide screens always show a claim; phones show the list until one is opened. */
  const shownId = openedId || current.items[0]?.id || "";

  const address = (claim: string, nextStatus = status) => {
    const query = new URLSearchParams();
    if (nextStatus !== FIRST_STATUS) query.set("status", nextStatus);
    if (claim) query.set("claim", claim);
    return query.size ? `${pathname}?${query}` : pathname;
  };

  const goToPage = async (page: number) => {
    if (page * PAGE_SIZE > claims.length && hasMore && !await loadMore()) return;
    setRequestedPage(page);
    router.replace(address(""), {scroll: false});
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className={`space-y-5 ${openedId ? "hidden lg:block" : ""}`}>
        <header className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Refund claims</h1>
            <p className="mt-1 text-sm text-slate-500">Customers asking for their money back</p>
          </div>
          <button data-admin-read-action type="button" disabled={loading} aria-label="Refresh" onClick={() => { setRequestedPage(1); setRefreshKey((key) => key + 1); void reload(); }} className={`${secondaryButton} shrink-0`}>
            <RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> <span className="hidden sm:inline">Refresh</span>
          </button>
        </header>
        <FilterTabs
          label="Filter claims by status"
          tabs={[...CLAIM_STATUSES, {value: "all", label: "All"}].map((tab) => ({...tab, count: counts[tab.value]}))}
          value={status}
          onChange={(value) => { setRequestedPage(1); router.replace(address("", value), {scroll: false}); }}
        />
      </div>

      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">The claims didn’t load. Check your connection and try again.</p>
          <button data-admin-read-action type="button" onClick={() => void (claims.length > 0 && hasMore ? loadMore() : reload())} className={secondaryButton}>Try again</button>
        </div>
      )}

      {claims.length > 0 || openedId ? (
        <div className={`grid items-start gap-5 ${claims.length > 0 ? "lg:grid-cols-[21rem_minmax(0,1fr)]" : ""}`}>
          {claims.length > 0 && (
            <div ref={topRef} aria-busy={loading} className={`min-w-0 scroll-mt-20 space-y-4 md:scroll-mt-20 ${openedId ? "hidden lg:block" : ""}`}>
              <ul className={`divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-opacity ${loading ? "opacity-60" : ""}`}>
                {current.items.map((claim) => {
                  const selected = claim.id === shownId;
                  return (
                    <li key={claim.id}>
                      <Link
                        href={address(claim.id)}
                        scroll={false}
                        aria-current={selected ? "true" : undefined}
                        onClick={() => {
                          /* On phones the claim replaces the list, so start at its top. */
                          if (window.matchMedia("(max-width: 1023px)").matches) window.scrollTo(0, 0);
                        }}
                        className={`block px-4 py-4 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 ${selected ? "lg:bg-orange-50" : "hover:bg-slate-50"}`}
                      >
                        <span className="flex items-start justify-between gap-3">
                          <span className="min-w-0 text-sm font-semibold text-slate-900">{claimReasonLabel(claim.reason)}</span>
                          <ClaimStatusBadge status={claim.status} />
                        </span>
                        <span className="mt-1 block truncate text-sm text-slate-600">{claim.customerName}</span>
                        <span className="mt-0.5 block break-words text-xs text-slate-500">{displayOrderNumber(claim.orderNumber)}{claim.createdAt && ` · ${formatOrderDateOnly(new Date(claim.createdAt))}`}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {(claims.length > PAGE_SIZE || hasMore) && (
                <StorePagination label="Claim pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={hasMore ? null : claims.length} hasNext={current.hasNext || hasMore} disabled={loading} stacked onPrevious={() => void goToPage(current.page - 1)} onNext={() => void goToPage(current.page + 1)} />
              )}
            </div>
          )}
          {shownId && (
            <div className={`min-w-0 ${openedId ? "" : "hidden lg:block"}`}>
              <ClaimPanel
                key={`${shownId}:${refreshKey}`}
                claimId={shownId}
                writable={writable}
                backHref={address("")}
                onDecided={() => {
                  /* Keep the decided claim open after it leaves this list. */
                  router.replace(address(shownId), {scroll: false});
                  void reload();
                }}
              />
            </div>
          )}
        </div>
      ) : loading ? (
        <div role="status" aria-label="Loading claims" className="animate-pulse divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
          {Array.from({length: 4}, (_, index) => <div key={index} className="space-y-2.5 px-5 py-5"><div className="h-4 w-40 rounded bg-slate-100" /><div className="h-3.5 w-3/4 rounded bg-slate-100" /></div>)}
        </div>
      ) : !failed && (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><RotateCcw aria-hidden="true" className="h-7 w-7" /></span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">{status === FIRST_STATUS ? "No claims to review" : status === "all" ? "No refund claims yet" : `No ${status} claims`}</h2>
          <p className="mt-1 text-sm text-slate-500">New claims from customers show up here.</p>
        </div>
      )}
    </div>
  );
}
