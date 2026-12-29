"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import Link from "next/link";
import {ChevronDown, History, Search, SearchX} from "lucide-react";
import {SettingsLoadProblem, SettingsPage} from "@/components/admin/settings/SettingsParts";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {useListBatches} from "@/hooks/useListBatches";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminAuditLog} from "@/types/adminWorkspace";
import {activityDetails, activityLink, activityTitle} from "@/utils/activityLog";
import {listPage} from "@/utils/listPage";
import {formatOrderDate} from "@/utils/orderDisplay";

const PAGE_SIZE = 15;
const SEARCH_DELAY_MS = 300;

function ActivityRow({log}: {log: AdminAuditLog}) {
  const details = activityDetails(log.details);
  const link = activityLink(log);

  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-900">{activityTitle(log.action)}</span>
          <span className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-slate-500">
            <span className="min-w-0 break-words">{log.actor.displayName || log.actor.email}</span>
            <span>{log.createdAt ? formatOrderDate(new Date(log.createdAt)) : "Just now"}</span>
          </span>
        </span>
        <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="space-y-4 border-t border-slate-100 bg-slate-50/60 px-4 py-4 sm:px-5">
        {log.reason && <p className="whitespace-pre-line break-words text-sm text-slate-800"><span className="font-semibold">Reason:</span> {log.reason}</p>}
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {details.map(({label, value}) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="mt-0.5 break-words text-sm font-medium text-slate-900">{value}</dd>
            </div>
          ))}
          <div className="min-w-0">
            <dt className="text-xs text-slate-500">ID</dt>
            <dd className="mt-0.5 break-all text-sm text-slate-700">{log.target.id}</dd>
          </div>
        </dl>
        {link && <Link href={link} className={`inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}>Open it</Link>}
      </div>
    </details>
  );
}

export function AdminActivityLogView() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [requestedPage, setRequestedPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);

  /* The server searches the whole log, so wait for a pause in typing. */
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search.trim());
      setRequestedPage(1);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  const {items: logs, loading, failed, hasMore, loadMore, reload} = useListBatches(useCallback(async (cursor?: string) => {
    const result = await adminWorkspaceClientService.getAuditLogs(query, cursor);
    return {items: result.logs, nextCursor: result.nextCursor};
  }, [query]));
  const current = listPage(logs, requestedPage, PAGE_SIZE);

  const goToPage = async (page: number) => {
    if (page * PAGE_SIZE > logs.length && hasMore && !await loadMore()) return;
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  return (
    <SettingsPage title="Activity log" note="What each admin changed, newest first. Nobody can edit or delete it." wide>
      <label className="relative block">
        <span className="sr-only">Search the activity log</span>
        <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Email, reason, name or ID" className={`${inputClass} pl-10`} />
      </label>

      <div ref={topRef} aria-busy={loading} className="scroll-mt-20 space-y-5 md:scroll-mt-8">
        {failed && <SettingsLoadProblem message="The activity log didn’t load. Check your connection and try again." onRetry={() => void (logs.length > 0 && hasMore ? loadMore() : reload())} />}
        {loading && logs.length === 0 ? (
          <div role="status" aria-label="Loading activity" className="h-96 animate-pulse rounded-2xl bg-slate-200/50" />
        ) : current.items.length > 0 ? (
          <ul className={`divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-opacity ${loading ? "opacity-60" : ""}`}>
            {current.items.map((log) => <li key={log.id}><ActivityRow log={log} /></li>)}
          </ul>
        ) : !failed && (
          <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600">{query ? <SearchX aria-hidden="true" className="h-7 w-7" /> : <History aria-hidden="true" className="h-7 w-7" />}</span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{query ? "Nothing matches" : "Nothing here yet"}</h2>
            <p className="mt-1 text-sm text-slate-500">{query ? "Try a shorter word." : "Changes by admins will show up here."}</p>
          </div>
        )}
        {(logs.length > PAGE_SIZE || (hasMore && logs.length > 0)) && (
          <StorePagination label="Activity pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={hasMore ? null : logs.length} hasNext={current.hasNext || hasMore} disabled={loading} onPrevious={() => void goToPage(current.page - 1)} onNext={() => void goToPage(current.page + 1)} />
        )}
      </div>
    </SettingsPage>
  );
}
