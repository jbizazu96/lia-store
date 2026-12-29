"use client";

import {useState} from "react";
import {ApproveDeletionDialog} from "@/components/admin/deletions/ApproveDeletionDialog";
import {ReasonDialog} from "@/components/admin/review/ReasonDialog";
import {ActionButton} from "@/components/admin/review/ReviewParts";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import type {ApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminAccountDeletionRequestDetail} from "@/types/adminWorkspace";
import {mayBePartlyDeleted} from "@/utils/accountDeletions";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

interface DeletionActionsProps {
  request: AdminAccountDeletionRequestDetail;
  review: ApplicationReview<AdminAccountDeletionRequestDetail>;
}

/** The decisions an administrator can still make about a request. */
export function DeletionActions({request, review}: DeletionActionsProps) {
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const {busy, run, reload, setError} = review;
  const [dialog, setDialog] = useState<"approve" | "ask" | "reject" | null>(null);
  const {id, status, owner, ownerType} = request;

  const decided = async (message: string) => {
    setDialog(null);
    setError("");
    showSuccess(message);
    await reload();
  };

  const approve = async (scheduledDeletionDate: string) => {
    const {scheduledDeletionAt} = await adminWorkspaceClientService.decideAccountDeletionRequest({requestId: id, decision: "approved", scheduledDeletionDate});
    await decided(scheduledDeletionAt ? `Deletion scheduled for ${formatOrderDateOnly(new Date(scheduledDeletionAt))}.` : "Deletion scheduled.");
  };

  const ask = async (notes: string) => {
    await adminWorkspaceClientService.decideAccountDeletionRequest({requestId: id, decision: "more_information_required", notes});
    await decided("Question sent.");
  };

  const reject = async (notes: string) => {
    await adminWorkspaceClientService.decideAccountDeletionRequest({requestId: id, decision: "rejected", notes});
    await decided("Request rejected.");
  };

  const retry = async () => {
    const agreed = await confirm({title: "Try the deletion again?", message: `${owner.name}’s account is deleted next Monday morning if nothing blocks it. This can’t be undone.`, confirmLabel: "Delete account", cancelLabel: "Not now", destructive: true});
    if (agreed) await run("retry", () => adminWorkspaceClientService.retryAccountDeletionRequest(id), "LIA will try again next Monday morning.");
  };

  const keep = async () => {
    const message = [
      status === "failed" && mayBePartlyDeleted(request.workflow) ? "Some information may already be gone, and it won’t come back." : "The deletion is cancelled and they can sign in again.",
      ownerType === "store" && "The store stays hidden until you approve it again in Store applications.",
      "LIA emails them.",
    ].filter(Boolean).join(" ");
    const agreed = await confirm({title: "Keep this account?", message, confirmLabel: "Keep account", cancelLabel: "Go back"});
    if (agreed) await run("keep", () => adminWorkspaceClientService.reinstateAccountDeletionRequest(id), "Account kept.");
  };

  return (
    <div className="space-y-2.5">
      {(status === "pending_review" || status === "more_information_required") && (
        <>
          <ActionButton label="Approve and schedule" tone="primary" busy={false} disabled={!request.engineSupported} onClick={() => setDialog("approve")} />
          <ActionButton label="Ask a question" tone="plain" busy={false} disabled={false} onClick={() => setDialog("ask")} />
          <ActionButton label="Reject request" tone="danger" busy={false} disabled={false} onClick={() => setDialog("reject")} />
          {!request.engineSupported && <p className="text-sm text-slate-600">LIA can’t delete this kind of account yet, so it can’t be approved.</p>}
        </>
      )}
      {status === "failed" && <ActionButton label="Try again" tone="primary" busy={busy === "retry"} disabled={busy !== ""} onClick={() => void retry()} />}
      {(status === "failed" || status === "approved") && <ActionButton label="Keep account" tone="plain" busy={busy === "keep"} disabled={busy !== ""} onClick={() => void keep()} />}

      {dialog === "approve" && <ApproveDeletionDialog name={owner.name} onConfirm={approve} onClose={() => setDialog(null)} />}
      {dialog === "ask" && (
        <ReasonDialog title={`Ask ${owner.name} a question`} description="LIA emails it to them. They can answer by replying to the email." label="Your question" placeholder="What do you need to know?" confirmLabel="Send question" tone="primary" onConfirm={ask} onClose={() => setDialog(null)} />
      )}
      {dialog === "reject" && (
        <ReasonDialog
          title="Reject this request?"
          description={`LIA emails them your reason, and they can sign in again.${ownerType === "store" ? " The store stays hidden until you approve it again in Store applications." : ""}`}
          label="Reason, sent to them"
          placeholder="Why can’t the account be deleted?"
          confirmLabel="Reject request"
          onConfirm={reject}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
