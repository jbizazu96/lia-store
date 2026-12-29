"use client";

import {useCallback} from "react";
import Link from "next/link";
import {ArrowLeft, Mail, Trash2} from "lucide-react";
import {DeletionActions} from "@/components/admin/deletions/DeletionActions";
import {DeletionStatusBadge} from "@/components/admin/deletions/DeletionStatusBadge";
import {Fact, reviewCardClass} from "@/components/admin/review/ReviewParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminAccountDeletionRequestDetail, AdminAccountDeletionStatus} from "@/types/adminWorkspace";
import {DELETION_EFFECTS, deletionReason, deletionStatusFrom, deletionStep, mayBePartlyDeleted} from "@/utils/accountDeletions";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const day = (value: string | null) => value ? formatOrderDateOnly(new Date(value)) : "";

/** The heading and sentence at the top of the side card. */
function summary({status, scheduledDeletionAt, workflow, adminDecision}: AdminAccountDeletionRequestDetail): {title: string; note: string} {
  switch (status as string) {
    case "pending_review": return {title: "Your decision", note: "They can’t use the account while they wait."};
    case "more_information_required": return {title: "Waiting for a reply", note: "Replies don’t show up here. Check your email, then decide."};
    case "approved":
    case "scheduled": {
      const retrying = workflow.attemptCount > 0;
      return retrying ? {title: "Trying again", note: "LIA starts again next Monday morning."} : {title: `Deletes on ${day(scheduledDeletionAt) || "the chosen day"}`, note: "They can’t use the account. You can keep it until that day. LIA deletes accounts on Monday mornings, so it happens that Monday or the next one."};
    }
    case "processing": return {title: "Deleting now", note: "This usually takes a few minutes."};
    case "failed": return {title: "The deletion stopped", note: "LIA tries up to 5 times by itself. Fix the problem, or try again now."};
    case "completed": return {title: "Account deleted", note: workflow.completedAt ? `Finished on ${day(workflow.completedAt)}.` : "Nothing left to do."};
    case "rejected": return {title: "Request rejected", note: `${adminDecision.decidedAt ? `Decided on ${day(adminDecision.decidedAt)}. ` : ""}They can use the account again.`};
    default: return {title: "Account kept", note: "The request was cancelled and the account wasn’t deleted."};
  }
}

interface AdminDeletionDetailViewProps {
  requestId: string;
  /** The list status to go back to. */
  from: AdminAccountDeletionStatus | null;
}

export function AdminDeletionDetailView({requestId, from}: AdminDeletionDetailViewProps) {
  const writable = useAdminAccess().canWrite("deletion_requests");
  const review = useApplicationReview(useCallback(() => adminWorkspaceClientService.getAccountDeletionRequest(requestId), [requestId]));
  const {application: request, failed, error, reload} = review;
  const backStatus = from ?? deletionStatusFrom(request?.status);
  const effects = request && DELETION_EFFECTS[request.ownerType];
  const status = request?.status as string | undefined;
  const removed = status === "completed";
  const kept = status === "rejected" || status === "cancelled";
  const decisionNote = request?.adminDecision.notes;
  const side = request && summary(request);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link href={`/admin/deletion-requests${backStatus ? `?status=${backStatus}` : ""}`} className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 ${focusRing}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All requests
      </Link>

      {request && (
        <header>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="min-w-0 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{removed ? "Deleted account" : request.owner.name}</h1>
            <DeletionStatusBadge status={request.status} large />
          </div>
          <p className="mt-1 text-sm text-slate-500">{[effects?.account, request.requestedAt && `Asked ${day(request.requestedAt)}`].filter(Boolean).join(" · ")}</p>
        </header>
      )}

      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">{request ? "This page couldn’t refresh, so it may be out of date." : "This request didn’t load. Check your connection and try again."}</p>
          <button data-admin-read-action type="button" onClick={() => void reload()} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
        </div>
      )}
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}

      {request && side ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section aria-labelledby="decision-heading" className={`${reviewCardClass} lg:sticky lg:top-8 lg:order-last`}>
            <h2 id="decision-heading" className="text-base font-semibold text-slate-900">{side.title}</h2>
            <p className="mt-1 text-sm text-slate-600">{side.note}</p>
            {writable && ["pending_review", "more_information_required", "approved", "failed"].includes(request.status) && <div className="mt-4"><DeletionActions request={request} review={review} /></div>}
            {request.owner.email && !removed && (
              <a href={`mailto:${request.owner.email}`} className={`mt-4 flex items-start gap-2 rounded-lg border-t border-slate-100 pt-4 text-sm font-medium text-orange-700 hover:text-orange-800 ${focusRing}`}>
                <Mail aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> <span className="min-w-0 break-words">{request.owner.email}</span>
              </a>
            )}
          </section>

          <div className="min-w-0 space-y-5">
            {request.status === "failed" && (
              <section aria-labelledby="problem-heading" className="rounded-2xl border border-red-200 bg-red-50 p-5 sm:p-6">
                <h2 id="problem-heading" className="text-base font-semibold text-red-900">What went wrong</h2>
                <p className="mt-2 break-words text-sm text-red-900">{request.workflow.lastError || "No details were saved."}</p>
                <p className="mt-3 text-sm text-red-800">
                  {request.workflow.failedStep && `Stopped at: ${deletionStep(request.workflow.failedStep)}. `}
                  {request.workflow.attemptCount > 0 && `Tried ${request.workflow.attemptCount === 1 ? "once" : `${request.workflow.attemptCount} times`}. `}
                  {mayBePartlyDeleted(request.workflow) ? "Some information may already be gone." : "Nothing was deleted yet."}
                </p>
              </section>
            )}

            <section aria-labelledby="request-heading" className={reviewCardClass}>
              <h2 id="request-heading" className="text-base font-semibold text-slate-900">Why they’re leaving</h2>
              <p className="mt-3 text-sm font-medium text-slate-900">{deletionReason(request.reasonCode)}</p>
              {request.reasonDetails && <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-slate-600">{request.reasonDetails}</p>}
              {decisionNote && (
                <dl className="mt-5 border-t border-slate-100 pt-4">
                  <Fact label={[request.adminDecision.decision === "more_information_required" ? "Your team asked" : "Your team’s message", day(request.adminDecision.decidedAt)].filter(Boolean).join(" · ")}><span className="whitespace-pre-line">{decisionNote}</span></Fact>
                </dl>
              )}
            </section>

            {effects && !kept && (
              <section aria-labelledby="effects-heading" className={reviewCardClass}>
                <h2 id="effects-heading" className="text-base font-semibold text-slate-900">{removed ? "What was deleted" : "What gets deleted"}</h2>
                <ul className="mt-3 space-y-2.5">
                  {effects.removed.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-slate-900"><Trash2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /> {item}</li>
                  ))}
                </ul>
                <p className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-600">{effects.kept}</p>
                {!removed && <p className="mt-2 text-sm text-slate-600">LIA checks first and stops if there is {effects.blockedBy}.</p>}
              </section>
            )}
          </div>
        </div>
      ) : !failed && (
        <div role="status" aria-label="Loading request" className="animate-pulse space-y-5">
          <div className="h-9 w-72 max-w-full rounded-lg bg-slate-200/70" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]"><div className="h-72 rounded-2xl bg-slate-200/50" /><div className="h-56 rounded-2xl bg-slate-200/50" /></div>
        </div>
      )}
    </div>
  );
}
