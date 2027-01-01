"use client";

import {useCallback} from "react";
import {Trash2} from "lucide-react";
import {DeletionActions} from "@/components/admin/deletions/DeletionActions";
import {requestCardClass, RequestPage} from "@/components/admin/requests/RequestParts";
import {Fact} from "@/components/admin/review/ReviewParts";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminAccountDeletionRequestDetail} from "@/types/adminWorkspace";
import {DELETION_EFFECTS, deletionReason, deletionStep, mayBePartlyDeleted} from "@/utils/accountDeletions";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const cardClass = `p-5 sm:p-6 ${requestCardClass}`;
const day = (value: string | null) => value ? formatOrderDateOnly(new Date(value)) : "";

/** The heading and sentence at the top of the side card. */
function summary({status, scheduledDeletionAt, workflow, adminDecision}: AdminAccountDeletionRequestDetail): {title: string; note: string} {
  switch (status as string) {
    case "pending_review": return {title: "Your answer", note: "They can’t use the account while they wait."};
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

/** Someone who wants their account deleted: why and what it does, beside the answer. */
export function DeletionRequestView({requestId}: {requestId: string}) {
  const writable = useAdminAccess().canWrite("deletion_requests");
  const review = useApplicationReview(
    useCallback(() => adminWorkspaceClientService.getAccountDeletionRequest(requestId), [requestId]),
  );
  const {application: request, failed, error, reload} = review;
  const effects = request && DELETION_EFFECTS[request.ownerType];
  const status = request?.status as string | undefined;
  const removed = status === "completed";
  const kept = status === "rejected" || status === "cancelled";
  const waiting = status === "pending_review" || status === "failed";
  const decisionNote = request?.adminDecision.notes;
  const side = request && summary(request);
  const canAct = writable && ["pending_review", "more_information_required", "approved", "failed"].includes(status ?? "");

  return (
    <RequestPage
      type="deletion"
      id={requestId}
      request={request && {
        name: removed ? "Deleted account" : request.owner.name,
        line: <>
          <span>{removed ? "Wanted" : "Wants"} to delete {effects ? `this ${effects.account.toLowerCase()}` : "this account"}</span>
          {request.owner.email && !removed && <a href={`mailto:${request.owner.email}`} className="break-all rounded font-medium text-orange-700 outline-none hover:text-orange-800 focus-visible:ring-2 focus-visible:ring-orange-500">{request.owner.email}</a>}
        </>,
        status: request.status,
        waiting,
        date: request.requestedAt,
      }}
      failed={failed}
      onRetry={() => void reload()}
      answerTitle={side?.title ?? ""}
      toAnswer={waiting && canAct}
      answer={request && side && (
        <>
          <p className="mt-1 text-sm leading-6 text-slate-600">{side.note}</p>
          {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">{error}</p>}
          {canAct && <div className="mt-5"><DeletionActions request={request} review={review} /></div>}
        </>
      )}
    >
      {request && (
        <>
          {request.status === "failed" && (
            <section aria-labelledby="problem-heading" className="rounded-3xl border border-red-200 bg-red-50 p-5 sm:p-6">
              <h2 id="problem-heading" className="text-lg font-semibold text-red-900">What went wrong</h2>
              <p className="mt-2 break-words text-sm text-red-900">{request.workflow.lastError || "No details were saved."}</p>
              <p className="mt-3 text-sm text-red-800">
                {request.workflow.failedStep && `Stopped at: ${deletionStep(request.workflow.failedStep)}. `}
                {request.workflow.attemptCount > 0 && `Tried ${request.workflow.attemptCount === 1 ? "once" : `${request.workflow.attemptCount} times`}. `}
                {mayBePartlyDeleted(request.workflow) ? "Some information may already be gone." : "Nothing was deleted yet."}
              </p>
            </section>
          )}

          <section aria-labelledby="request-heading" className={cardClass}>
            <h2 id="request-heading" className="text-lg font-semibold text-slate-900">Why they’re leaving</h2>
            <p className="mt-3 text-sm font-medium text-slate-900">{deletionReason(request.reasonCode)}</p>
            {request.reasonDetails && <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-slate-600">{request.reasonDetails}</p>}
            {decisionNote && (
              <dl className="mt-5 border-t border-slate-100 pt-4">
                <Fact label={[request.adminDecision.decision === "more_information_required" ? "Your team asked" : "Your team’s message", day(request.adminDecision.decidedAt)].filter(Boolean).join(" · ")}><span className="whitespace-pre-line">{decisionNote}</span></Fact>
              </dl>
            )}
          </section>

          {effects && !kept && (
            <section aria-labelledby="effects-heading" className={cardClass}>
              <h2 id="effects-heading" className="text-lg font-semibold text-slate-900">{removed ? "What was deleted" : "What gets deleted"}</h2>
              <ul className="mt-3 space-y-2.5">
                {effects.removed.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-slate-900"><Trash2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /> {item}</li>
                ))}
              </ul>
              <p className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-600">{effects.kept}</p>
              {!removed && <p className="mt-2 text-sm text-slate-600">LIA checks first and stops if there is {effects.blockedBy}.</p>}
            </section>
          )}
        </>
      )}
    </RequestPage>
  );
}
