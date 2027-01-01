"use client";

import {useCallback, useState} from "react";
import Link from "next/link";
import {ChevronDown, History, SearchX} from "lucide-react";
import {AdminList} from "@/components/admin/list/AdminList";
import {AdminSearchForm, type AdminSearch} from "@/components/admin/list/AdminSearchForm";
import {RequestFace} from "@/components/admin/requests/RequestParts";
import {SettingsPage} from "@/components/admin/settings/SettingsParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {usePagedList} from "@/hooks/usePagedList";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminAuditLog} from "@/types/adminWorkspace";
import {activityDetails, activityLink, activityTitle} from "@/utils/activityLog";
import {formatOrderDate} from "@/utils/orderDisplay";

function ActivityRow({log}: {log: AdminAuditLog}) {
  const details = activityDetails(log.details);
  const link = activityLink(log);

  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:px-5 [&::-webkit-details-marker]:hidden">
        <RequestFace name={log.actor.displayName || log.actor.email} />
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
  const [search, setSearch] = useState<AdminSearch | null>(null);
  const list = usePagedList(
    useCallback(async (cursor?: string) => {
      const result = await adminWorkspaceClientService.getAuditLogs(search?.words, cursor);
      return {items: result.logs, nextCursor: result.nextCursor};
    }, [search]),
    useCallback(() => {
      const last = adminWorkspaceClientService.getAuditLogs.last(search?.words);
      return last && {items: last.logs, nextCursor: last.nextCursor};
    }, [search]),
  );

  return (
    <SettingsPage title="Activity log" note="What each admin changed, newest first. Nobody can edit or delete it." wide>
      <AdminSearchForm label="Search the activity log" placeholder="Email, reason, name or ID" value={search} busy={list.loading} onSearch={(next) => { list.firstPage(); setSearch(next); }} />
      <AdminList
        list={list}
        people="changes"
        rowKey={(log) => log.id}
        empty={search ? {icon: SearchX, title: "Nothing matches", text: "Try a shorter word."} : {icon: History, title: "Nothing here yet", text: "Changes by admins will show up here."}}
      >
        {(log) => <ActivityRow log={log} />}
      </AdminList>
    </SettingsPage>
  );
}
