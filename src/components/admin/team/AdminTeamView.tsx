"use client";

import {useRef, useState} from "react";
import Link from "next/link";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {requestCardClass} from "@/components/admin/requests/RequestParts";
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

const CARD = `flex h-full flex-col p-5 sm:p-6 ${requestCardClass}`;

function MemberDetails({member, isYou}: {member: ManagedAdminUser; isYou: boolean}) {
  const isMaster = member.role === "master_admin";
  return (
    <>
      <span className="flex items-start justify-between gap-3">
        <TeamAvatar member={member} />
        {(isMaster || !member.isActive) && <TeamBadge member={member} />}
      </span>
      <span className="mt-4 block min-w-0 break-words text-lg font-semibold text-slate-900">{memberName(member)}{isYou && " (you)"}</span>
      {member.displayName && <span className="mt-0.5 block text-sm text-slate-600 [overflow-wrap:anywhere]">{member.email}</span>}
      <span className="mt-4 block border-t border-slate-100 pt-4 text-sm font-medium text-slate-900">{isMaster ? "Can edit everything" : accessSummary(member.permissions)}</span>
      <span className="mt-1 block text-sm text-slate-600">{member.lastWorkspaceAccessAt ? `Last here ${formatOrderDateOnly(new Date(member.lastWorkspaceAccessAt))}` : "Hasn’t signed in yet"}</span>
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
  const working = team.filter(({role, isActive}) => role === "master_admin" || isActive).length;

  const goToPage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <OrangeTop
        label="Admin users"
        title={!loaded ? "Who runs LIA" : working === 1 ? "You run LIA alone" : `${working} people run LIA`}
        text="Share the work, and choose what each one can open."
        action={{href: `${TEAM_HREF}/new`, label: "Add admin user"}}
      />

      <div ref={topRef} className="scroll-mt-20 space-y-5 md:scroll-mt-20">
        {failed && <TeamLoadError message={loaded ? "The list couldn’t refresh, so it may be out of date." : "The admin users didn’t load. Check your connection and try again."} onRetry={() => void reload()} />}
        {!loaded && !failed && (
          <div role="status" aria-label="Loading admin users" className="animate-pulse divide-y divide-slate-100 rounded-3xl border border-slate-200/80 bg-white">
            {Array.from({length: 3}, (_, index) => (
              <div key={index} className="flex items-center gap-4 px-5 py-5"><span className="h-11 w-11 rounded-full bg-slate-100" /><span className="h-4 w-1/2 rounded bg-slate-100" /></div>
            ))}
          </div>
        )}
        {current.items.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {current.items.map((member) => (
              <li key={member.uid} className="min-w-0">
                {member.role === "master_admin"
                  ? <div className={CARD}><MemberDetails member={member} isYou={member.uid === administrator.uid} /></div>
                  : <Link href={`${TEAM_HREF}/${member.uid}`} className={`${CARD} transition-colors hover:border-orange-300 ${focusRing}`}><MemberDetails member={member} isYou={false} /></Link>}
              </li>
            ))}
          </ul>
        )}
        {loaded && team.every(({role}) => role === "master_admin") && (
          <p className="px-1 text-sm text-slate-600">Nobody else yet. Add someone to share the work, and choose which pages they can open.</p>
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
