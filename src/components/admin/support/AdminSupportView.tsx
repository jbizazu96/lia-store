"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {Headphones, RefreshCw} from "lucide-react";
import {SupportConversation, type SupportAssignee} from "@/components/admin/support/SupportConversation";
import {SupportStatusBadge} from "@/components/admin/support/SupportStatusBadge";
import {StorePagination} from "@/components/store/StorePagination";
import {focusRing} from "@/components/store/StoreFormFields";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {SUPPORT_STATUSES, supportOwnerLabel} from "@/config/supportStatus";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useListBatches} from "@/hooks/useListBatches";
import {accountSupportClientService, type AccountSupportRequest} from "@/services/support/accountSupportClientService";
import {sentenceLabel} from "@/utils/adminOrders";
import {listPage} from "@/utils/listPage";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const PAGE_SIZE = 15;
const TABS = [{value: "all", label: "All"}, ...SUPPORT_STATUSES];
const secondaryButton = `inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 ${focusRing}`;

export function AdminSupportView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const {canWrite} = useAdminAccess();
  const status = SUPPORT_STATUSES.find(({value}) => value === params.get("status"))?.value ?? "all";
  const openedId = params.get("request") ?? "";
  const [requestedPage, setRequestedPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [assignees, setAssignees] = useState<SupportAssignee[]>([]);
  const topRef = useRef<HTMLDivElement>(null);

  const {items: requests, setItems, loading, failed, hasMore, loadMore, reload} = useListBatches(
    useCallback(async (cursor?: string) => {
      const result = await accountSupportClientService.listAdmin(status, cursor);
      return {items: result.requests, nextCursor: result.nextCursor};
    }, [status]),
    useCallback(() => {
      const last = accountSupportClientService.listAdmin.last(status);
      return last && {items: last.requests, nextCursor: last.nextCursor};
    }, [status]),
  );

  useEffect(() => {
    void accountSupportClientService.getAssignees()
      .then((result) => setAssignees(result.assignees))
      .catch((error) => console.error("Failed to load support administrators:", error));
  }, []);

  const updateListed = useCallback((changed: AccountSupportRequest) => {
    setItems((current) => current.map((item) => item.id === changed.id ? changed : item));
  }, [setItems]);

  const current = listPage(requests, requestedPage, PAGE_SIZE);
  /* Wide screens always show a conversation; phones show the list until one is opened. */
  const shownId = openedId || current.items[0]?.id || "";

  const address = (request: string, nextStatus = status) => {
    const query = new URLSearchParams();
    if (nextStatus !== "all") query.set("status", nextStatus);
    if (request) query.set("request", request);
    return query.size ? `${pathname}?${query}` : pathname;
  };

  const goToPage = async (page: number) => {
    if (page * PAGE_SIZE > requests.length && hasMore && !await loadMore()) return;
    setRequestedPage(page);
    router.replace(address(""), {scroll: false});
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  const list = (
    <div ref={topRef} aria-busy={loading} className={`min-w-0 scroll-mt-20 space-y-4 md:scroll-mt-8 ${openedId ? "hidden lg:block" : ""}`}>
      <ul className={`divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-opacity ${loading ? "opacity-60" : ""}`}>
        {current.items.map((item) => {
          const selected = item.id === shownId;
          return (
            <li key={item.id}>
              <Link
                href={address(item.id)}
                scroll={false}
                aria-current={selected ? "true" : undefined}
                onClick={() => {
                  /* On phones the conversation replaces the list, so start at its top. */
                  if (window.matchMedia("(max-width: 1023px)").matches) window.scrollTo(0, 0);
                }}
                className={`block px-4 py-4 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 ${selected ? "lg:bg-orange-50" : "hover:bg-slate-50"}`}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0 truncate text-sm font-semibold text-slate-900">{item.ownerName}</span>
                  <SupportStatusBadge status={item.status} />
                </span>
                <span className="mt-1 line-clamp-2 break-words text-sm text-slate-600">{item.message}</span>
                <span className="mt-1.5 block text-xs text-slate-500">
                  {supportOwnerLabel(item.ownerType)} · {sentenceLabel(item.reason)}{item.createdAt && ` · ${formatOrderDateOnly(new Date(item.createdAt))}`}
                </span>
                {item.assignedTo && <span className="mt-0.5 block truncate text-xs text-slate-500">Handled by {item.assignedTo.name || item.assignedTo.email}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      {(requests.length > PAGE_SIZE || hasMore) && (
          <StorePagination
            label="Support request pages"
            page={current.page}
            pageSize={PAGE_SIZE}
            visibleCount={current.items.length}
            totalCount={hasMore ? null : requests.length}
            hasNext={current.hasNext || hasMore}
            disabled={loading}
            stacked
            onPrevious={() => void goToPage(current.page - 1)}
            onNext={() => void goToPage(current.page + 1)}
          />
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className={`space-y-5 ${openedId ? "hidden lg:block" : ""}`}>
        <header className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Support requests</h1>
            <p className="mt-1 text-sm text-slate-500">Questions from stores, drivers and website visitors</p>
          </div>
          <button
            data-admin-read-action
            type="button"
            disabled={loading}
            aria-label="Refresh"
            onClick={() => {
              setRequestedPage(1);
              setRefreshKey((key) => key + 1);
              void reload();
            }}
            className={`${secondaryButton} shrink-0`}
          >
            <RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> <span className="hidden sm:inline">Refresh</span>
          </button>
        </header>
        <FilterTabs
          label="Filter support requests by status"
          tabs={TABS}
          value={status}
          onChange={(value) => {
            setRequestedPage(1);
            router.replace(address("", value), {scroll: false});
          }}
        />
      </div>

      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">The requests didn’t load. Check your connection and try again.</p>
          <button data-admin-read-action type="button" onClick={() => void (requests.length > 0 && hasMore ? loadMore() : reload())} className={secondaryButton}>Try again</button>
        </div>
      )}

      {requests.length > 0 || openedId ? (
        <div className={`grid items-start gap-5 ${requests.length > 0 ? "lg:grid-cols-[21rem_minmax(0,1fr)]" : ""}`}>
          {requests.length > 0 && list}
          {shownId && (
            <div className={`min-w-0 lg:h-full ${openedId ? "" : "hidden lg:block"}`}>
              <SupportConversation
                key={`${shownId}:${refreshKey}`}
                requestId={shownId}
                listed={requests.find((item) => item.id === shownId)}
                assignees={assignees}
                writable={canWrite("support")}
                backHref={address("")}
                onChanged={updateListed}
              />
            </div>
          )}
        </div>
      ) : loading ? (
        <div role="status" aria-label="Loading support requests" className="animate-pulse divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
          {Array.from({length: 4}, (_, index) => (
            <div key={index} className="space-y-2.5 px-5 py-5">
              <div className="h-4 w-40 rounded bg-slate-100" />
              <div className="h-3.5 w-3/4 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : !failed && (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600">
            <Headphones aria-hidden="true" className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">{status === "all" ? "No support requests" : `Nothing ${SUPPORT_STATUSES.find(({value}) => value === status)?.label.toLowerCase()}`}</h2>
          <p className="mt-1 text-sm text-slate-500">{status === "all" ? "New questions will show up here." : "Choose another status to see more requests."}</p>
        </div>
      )}
    </div>
  );
}
