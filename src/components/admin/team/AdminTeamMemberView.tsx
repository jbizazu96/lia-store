"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import {ActionButton, Fact, reviewCardClass} from "@/components/admin/review/ReviewParts";
import {TEAM_HREF, TeamAvatar, TeamBackLink, TeamBadge, TeamLoadError} from "@/components/admin/team/TeamParts";
import {TeamMemberForm, type TeamMemberDraft} from "@/components/admin/team/TeamMemberForm";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminUserClientService} from "@/services/admin/adminUserClientService";
import {memberName} from "@/utils/adminTeam";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

/** One staff admin: their name, what they can open, and whether they can sign in. */
export function AdminTeamMemberView({uid}: {uid: string}) {
  const router = useRouter();
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const {application: loaded, failed, busy, error, setError, reload, run} = useApplicationReview(adminUserClientService.list);
  const [deleting, setDeleting] = useState(false);
  const member = loaded?.users.find((user) => user.uid === uid && user.role !== "master_admin") ?? null;
  const working = busy !== "" || deleting;

  const save = async ({displayName, permissions}: TeamMemberDraft) => {
    if (!member) return;
    await adminUserClientService.update({uid, displayName, permissions, isActive: member.isActive});
    await reload();
    showSuccess("Changes saved.");
  };

  /* Sends what is already saved, so edits still in the form are not saved by surprise. */
  const setActive = async (isActive: boolean) => {
    if (!member) return;
    if (!isActive && !await confirm({title: `Turn off ${memberName(member)}’s access?`, message: "They can’t open admin until you turn it back on. Their settings are kept.", confirmLabel: "Turn off access", cancelLabel: "Keep access", destructive: true})) return;
    await run("active", () => adminUserClientService.update({uid, displayName: member.displayName, permissions: member.permissions, isActive}), isActive ? "They can sign in again." : "Access turned off.");
  };

  const remove = async () => {
    if (!member || !await confirm({title: `Delete ${memberName(member)}?`, message: "This deletes their account and can’t be undone. To stop them for a while, turn off their access instead.", confirmLabel: "Delete admin user", cancelLabel: "Keep them", destructive: true})) return;
    setDeleting(true);
    setError("");
    try {
      await adminUserClientService.delete(uid);
      showSuccess("Admin user deleted.");
      router.replace(TEAM_HREF);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "This account couldn’t be deleted. Please try again.");
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <TeamBackLink />
      {member && (
        <header className="flex items-start gap-4">
          <TeamAvatar member={member} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="min-w-0 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{memberName(member)}</h1>
              <TeamBadge member={member} large />
            </div>
            {member.displayName && <p className="mt-1 break-words text-sm text-slate-600">{member.email}</p>}
          </div>
        </header>
      )}
      {failed && <TeamLoadError message={loaded ? "This page couldn’t refresh, so it may be out of date." : "This page didn’t load. Check your connection and try again."} onRetry={() => void reload()} />}
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}

      {member && (
        <TeamMemberForm
          initial={member}
          isNew={false}
          onSave={save}
          side={(
            <section aria-labelledby="account-heading" className={reviewCardClass}>
              <h2 id="account-heading" className="text-lg font-semibold text-slate-900">{member.isActive ? "Can sign in" : "Can’t sign in"}</h2>
              <dl className="mt-4 space-y-3">
                <Fact label="Last here">{member.lastWorkspaceAccessAt ? formatOrderDateOnly(new Date(member.lastWorkspaceAccessAt)) : "Not yet"}</Fact>
                {member.createdAt && <Fact label="Added">{formatOrderDateOnly(new Date(member.createdAt))}</Fact>}
              </dl>
              <div className="mt-5 space-y-2.5">
                {member.isActive
                  ? <ActionButton label="Turn off access" tone="plain" busy={busy === "active"} disabled={working} onClick={() => void setActive(false)} />
                  : <ActionButton label="Turn access back on" tone="primary" busy={busy === "active"} disabled={working} onClick={() => void setActive(true)} />}
                <ActionButton label="Delete admin user" tone="danger" busy={deleting} disabled={working} onClick={() => void remove()} />
              </div>
            </section>
          )}
        />
      )}

      {loaded && !member && (
        <div className="rounded-3xl border border-slate-200/80 bg-white px-6 py-16 text-center">
          <h1 className="text-lg font-semibold text-slate-900">This admin user isn’t here</h1>
          <p className="mt-1 text-sm text-slate-500">They may have been deleted. The master admin can’t be changed.</p>
        </div>
      )}
      {!loaded && !failed && <div role="status" aria-label="Loading admin user" className="animate-pulse space-y-5"><div className="h-9 w-64 rounded-lg bg-slate-200/70" /><div className="h-96 rounded-2xl bg-slate-200/50" /></div>}
    </div>
  );
}
