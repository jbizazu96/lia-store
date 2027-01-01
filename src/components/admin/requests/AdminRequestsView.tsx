"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import Link from "next/link";
import {useRouter, useSearchParams} from "next/navigation";
import {Coffee, RefreshCw} from "lucide-react";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {LoadFailed, requestCardClass, RequestRow} from "@/components/admin/requests/RequestParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {REQUEST_TYPES} from "@/config/requestTypes";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useAdminOverview} from "@/context/AdminOverviewContext";
import {PAGE_SIZE, usePagedList} from "@/hooks/usePagedList";
import {adminWorkspaceClientService as workspace} from "@/services/admin/adminWorkspaceClientService";
import type {AdminRequestListItem, AdminRequestType} from "@/types/adminWorkspace";
import {requestAddress, requestName, requestsAddress, requestsView, type RequestsView} from "@/utils/adminRequests";
import {timeSince} from "@/utils/waitingTime";

const listClass = `divide-y divide-slate-100 overflow-hidden transition-opacity ${requestCardClass}`;
const LATELY = 5;

/** Everyone who waits for an answer, whatever they ask for. Undefined while it loads. */
function useWaiting() {
  const [waiting, setWaiting] = useState<{requests: AdminRequestListItem[]; more: boolean} | undefined>(undefined);
  const load = useCallback(() => {
    void workspace.getRequests()
      .then(({requests, nextCursor}) => setWaiting({requests, more: nextCursor !== null}))
      .catch((error) => console.error("Failed to load who is waiting:", error));
  }, []);
  useEffect(() => {
    queueMicrotask(() => {
      const last = workspace.getRequests.last();
      if (last) setWaiting({requests: last.requests, more: last.nextCursor !== null});
      load();
    });
  }, [load]);
  return {waiting, load};
}

function Loading() {
  return (
    <div role="status" aria-label="Loading requests" className={`animate-pulse divide-y divide-slate-100 motion-reduce:animate-none ${requestCardClass}`}>
      {Array.from({length: 4}, (_, index) => <div key={index} className="flex items-center gap-4 px-5 py-5"><span className="h-11 w-11 rounded-full bg-slate-100" /><span className="h-4 w-1/2 rounded bg-slate-100" /></div>)}
    </div>
  );
}

/** What was answered last, so that an empty page still shows something. */
function AnsweredLately({type}: {type: AdminRequestType | null}) {
  const [requests, setRequests] = useState<AdminRequestListItem[]>([]);
  useEffect(() => {
    let current = true;
    void workspace.getRequests({type, answered: true})
      .then((result) => { if (current) setRequests(result.requests.slice(0, LATELY)); })
      .catch((error) => console.error("Failed to load answered requests:", error));
    return () => { current = false; };
  }, [type]);

  if (requests.length === 0) return null;
  const view: RequestsView = {type, answered: true};
  return (
    <section aria-labelledby="lately-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <h2 id="lately-heading" className="text-lg font-semibold text-slate-900">Answered lately</h2>
        <Link href={requestsAddress(view)} className={`rounded-md text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>See all</Link>
      </div>
      <ul className={listClass}>{requests.map((request) => <li key={`${request.type}-${request.id}`}><RequestRow request={request} view={view} /></li>)}</ul>
    </section>
  );
}

function List({view, onRefresh}: {view: RequestsView; onRefresh: () => void}) {
  const {type, answered} = view;
  const topRef = useRef<HTMLDivElement>(null);
  const list = usePagedList(
    useCallback(async (cursor?: string) => {
      const {requests, nextCursor} = await workspace.getRequests({type, answered}, cursor);
      return {items: requests, nextCursor};
    }, [answered, type]),
    useCallback(() => {
      const last = workspace.getRequests.last({type, answered});
      return last && {items: last.requests, nextCursor: last.nextCursor};
    }, [answered, type]),
  );
  const {rows, page, loading, failed, hasNext} = list;
  const kind = REQUEST_TYPES.find((item) => item.type === type);
  const goToPage = async (next: number) => {
    if (await list.goToPage(next)) window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  return (
    <div ref={topRef} aria-busy={loading} className="scroll-mt-20 space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{kind?.name ?? "All requests"}{answered && ", answered"}</h2>
          <p className="text-sm text-slate-600">{answered ? "Newest first" : "The longest wait first"}</p>
        </div>
        <button data-admin-read-action type="button" disabled={loading} aria-label="Refresh" onClick={() => { list.firstPage(); void list.reload(); onRefresh(); }} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 ${focusRing}`}>
          <RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? "animate-spin motion-reduce:animate-none" : ""}`} />
        </button>
      </div>

      {failed && <LoadFailed text="The requests didn’t load. Check your connection and try again." disabled={loading} onRetry={list.retry} />}

      {rows.length > 0 ? (
        <ul className={`${listClass} ${loading ? "opacity-60" : ""}`}>{rows.map((request) => <li key={`${request.type}-${request.id}`}><RequestRow request={request} view={view} /></li>)}</ul>
      ) : loading ? <Loading /> : !failed && (
        <div className={`flex flex-col items-center px-6 py-10 text-center ${requestCardClass}`}>
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Coffee aria-hidden="true" className="h-7 w-7" /></span>
          <h3 className="mt-4 text-lg font-semibold text-slate-900">{answered ? "Nothing answered yet" : !kind ? "Nobody is waiting for you" : kind.type === "support" ? "No questions to answer" : `No ${kind.name.toLowerCase()} to answer`}</h3>
          <p className="mt-1 text-sm text-slate-600">{answered ? "Requests move here once you answer them." : "New ones show up here."}</p>
        </div>
      )}

      {rows.length > 0 && (page > 1 || hasNext) && (
        <StorePagination label="Pages of requests" page={page} pageSize={PAGE_SIZE} visibleCount={rows.length} totalCount={list.hasMore ? null : list.items.length} hasNext={hasNext} disabled={loading} onPrevious={() => void goToPage(page - 1)} onNext={() => void goToPage(page + 1)} />
      )}
      {!answered && !loading && !failed && rows.length === 0 && <div className="pt-2"><AnsweredLately type={type} /></div>}
    </div>
  );
}

/** Support, refund claims and account deletions in one list, whoever waits longest first. */
export function AdminRequestsView() {
  const router = useRouter();
  const view = requestsView(useSearchParams());
  const {can} = useAdminAccess();
  const {overview, reload: reloadCounts} = useAdminOverview();
  const {waiting, load} = useWaiting();
  const kinds = REQUEST_TYPES.filter(({permission}) => can(permission));
  const queue = overview?.reviewQueue;

  /* Without Home's permission there are no counts, only the first page of the list. */
  const counted = queue && kinds.reduce((sum, kind) => sum + queue[kind.queue], 0);
  const total = counted ?? waiting?.requests.length;
  const more = counted === undefined && waiting?.more;
  const first = waiting?.requests[0];
  const people = total === 1 ? "1 person is waiting for your answer" : `${total?.toLocaleString("en-US")}${more ? "+" : ""} people are waiting for your answer`;
  const wait = first && timeSince(first.date);
  const go = (next: Partial<RequestsView>) => router.replace(requestsAddress({...view, ...next}), {scroll: false});

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <OrangeTop
        label="Requests"
        title={total === undefined ? "Who is waiting for you" : total === 0 ? "Nobody is waiting for you" : people}
        text={total === 0 ? "You answered everyone." : wait ? `The longest wait is ${wait}.` : "Stores, drivers and customers who need LIA."}
        action={first && total !== 0 ? {href: requestAddress(first), label: `Answer ${requestName(first)}`} : null}
      />

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {kinds.length > 1 && (
          <FilterTabs
            label="Kind of request"
            tabs={[{value: "", label: "All", count: view.answered ? undefined : counted}, ...kinds.map(({type, name, queue: key, icon}) => ({value: type as string, label: name, icon, count: view.answered ? undefined : queue?.[key]}))]}
            value={view.type ?? ""}
            onChange={(value) => go({type: kinds.find(({type}) => type === value)?.type ?? null})}
          />
        )}
        <div role="group" aria-label="Waiting or answered" className="flex shrink-0 rounded-xl bg-slate-200/60 p-1">
          {([[false, "Waiting"], [true, "Answered"]] as const).map(([answered, label]) => (
            <button key={label} data-admin-read-action type="button" aria-pressed={view.answered === answered} onClick={() => go({answered})} className={`h-9 flex-1 rounded-lg px-4 text-sm font-semibold transition-colors ${focusRing} ${view.answered === answered ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>{label}</button>
          ))}
        </div>
      </div>

      <List key={requestsAddress(view)} view={view} onRefresh={() => { load(); reloadCounts(); }} />
    </div>
  );
}
