"use client";

import {useRouter} from "next/navigation";
import {TEAM_HREF, TeamBackLink} from "@/components/admin/team/TeamParts";
import {TeamMemberForm, type TeamMemberDraft} from "@/components/admin/team/TeamMemberForm";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {adminUserClientService} from "@/services/admin/adminUserClientService";

const EMPTY = {displayName: "", email: "", permissions: {}};

export function AdminNewTeamMemberView() {
  const router = useRouter();
  const {showSuccess} = useSuccessToast();

  const add = async (draft: TeamMemberDraft) => {
    await adminUserClientService.create(draft);
    showSuccess(`${draft.displayName} can sign in now.`);
    router.replace(TEAM_HREF);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <TeamBackLink />
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Add admin user</h1>
        <p className="mt-1 text-sm text-slate-500">LIA doesn’t email them, so send them the email and password yourself.</p>
      </header>
      <TeamMemberForm initial={EMPTY} isNew onSave={add} />
    </div>
  );
}
