"use client";

import {useRef, useState} from "react";
import Link from "next/link";
import {ChevronRight, Plus} from "lucide-react";
import {TEAM_HREF, TeamAvatar, TeamBadge, TeamLoadError} from "@/components/admin/team/TeamParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminUserClientService} from "@/services/admin/adminUserClientService";
import type {ManagedAdminUser} from "@/types/adminAccess";
import {accessSummary, memberName, sortTeam} from "@/utils/adminTeam";
import {listPage} from "@/utils/listPage";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const PAGE_SIZE = 15;

function MemberDetails({member, isYou}: {member: ManagedAdminUser; isYou: boolean}) {
  const isMaster = member.role === "master_admin";
  return (
    <>
      <TeamAvatar member={member} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 break-words text-sm font-semibold text-slate-900">{memberName(member)}{isYou && " (you)"}</span>
          {(isMaster || !member.isActive) && <TeamBadge member={member} />}
        </span>
        {member.displayName && <span className="mt-0.5 block break-words text-sm text-slate-600">{member.email}</span>}
        <span className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500">
          <span>{isMaster ? "Can edit everything" : accessSummary(member.permissions)}</span>
          <span>{member.lastWorkspaceAccessAt ? `Last here ${formatOrderDateOnly(new Date(member.lastWorkspaceAccessAt))}` : "Hasn’t signed in yet"}</span>
        </span>
      </span>
    </>
  );
}

export function AdminTeamView() {
  const {administrator} = useAdminAccess();
  const {application: loaded, failed, reload} = useApplicationReview(adminUserClientService.list, adminUserClientService.list.last);
  const [requestedPage, setRequestedPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);
  const team = sortTeam(loaded?.users ?? []);
  const current = listPage(team, requestedPage, PAGE_SIZE);
  const rowClass = "flex items-center gap-3 px-4 py-4 sm:gap-4 sm:px-5";

  const goToPage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Admin users</h1>
          <p className="mt-1 text-sm text-slate-500">People who help you run LIA, and what each one can open</p>
        </div>
        <Link href={`${TEAM_HREF}/new`} className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 sm:h-11 ${focusRing}`}>
          <Plus aria-hidden="true" className="h-4 w-4" /> Add admin user
        </Link>
      </header>

      <div ref={topRef} className="scroll-mt-20 space-y-5 md:scroll-mt-20">
        {failed && <TeamLoadError message={loaded ? "The list couldn’t refresh, so it may be out of date." : "The admin users didn’t load. Check your connection and try again."} onRetry={() => void reload()} />}
        {!loaded && !failed && (
          <div role="status" aria-label="Loading admin users" className="animate-pulse divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
            {Array.from({length: 3}, (_, index) => (
              <div key={index} className="flex items-center gap-4 px-5 py-5"><span className="h-11 w-11 rounded-full bg-slate-100" /><span className="h-4 w-1/2 rounded bg-slate-100" /></div>
            ))}
          </div>
        )}
        {current.items.length > 0 && (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            {current.items.map((member) => (
              <li key={member.uid}>
                {member.role === "master_admin" ? (
                  <div className={rowClass}><MemberDetails member={member} isYou={member.uid === administrator.uid} /></div>
                ) : (
                  <Link href={`${TEAM_HREF}/${member.uid}`} className={`group ${rowClass} outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500`}>
                    <MemberDetails member={member} isYou={false} />
                    <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
        {loaded && team.every(({role}) => role === "master_admin") && (
          <p className="px-1 text-sm text-slate-500">Nobody else yet. Add someone to share the work, and choose which pages they can open.</p>
        )}
        {team.length > PAGE_SIZE && (
          <StorePagination
            label="Admin user pages"
            page={current.page}
            pageSize={PAGE_SIZE}
            visibleCount={current.items.length}
            totalCount={team.length}
            hasNext={current.hasNext}
            disabled={false}
            onPrevious={() => goToPage(current.page - 1)}
            onNext={() => goToPage(current.page + 1)}
          />
        )}
      </div>
    </div>
  );
}
