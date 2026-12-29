import {ActionButton, CheckRow, StateRow} from "@/components/admin/review/ReviewParts";
import type {AdminDriverApplicationDetail} from "@/types/adminWorkspace";

export type DriverAction = "approve" | "unapprove" | "suspend" | "unsuspend" | "reject";

interface DriverStatusCardProps {
  driver: AdminDriverApplicationDetail;
  writable: boolean;
  /** The action being saved, if any. */
  busy: string;
  onAction: (action: DriverAction) => void;
}

export function DriverStatusCard({driver, writable, busy, onAction}: DriverStatusCardProps) {
  const {isApproved, stripe} = driver;
  const suspended = driver.status === "suspended";
  const required = driver.documents.filter((document) => document.required);
  const approvedCount = required.filter(({review}) => review.reviewStatus === "approved").length;
  const documentsReady = approvedCount === required.length;
  const payoutsReady = stripe.detailsSubmitted && stripe.transfersEnabled && stripe.payoutsEnabled && !stripe.requiresAction;

  const button = (action: DriverAction, label: string, tone: "primary" | "plain" | "danger", disabled = false) => (
    <ActionButton label={label} tone={tone} busy={busy === action} disabled={busy !== "" || disabled} onClick={() => onAction(action)} />
  );

  return (
    <section aria-labelledby="status-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5">
      <h2 id="status-heading" className="text-base font-semibold text-slate-900">Driver status</h2>
      <ul className="mt-4">
        <StateRow on={isApproved} label={isApproved ? "Approved" : "Not approved"} note={isApproved ? "Can use the driver app" : "Can’t use the driver app"} />
      </ul>

      <ul aria-label="What the driver has finished" className="mt-5 space-y-2.5 border-t border-slate-100 pt-5">
        <CheckRow done={documentsReady} label="Documents" note={required.length === 0 ? "none required" : `${approvedCount} of ${required.length} approved`} />
        <CheckRow done={payoutsReady} label="Stripe payouts" note={payoutsReady ? "ready" : stripe.requiresAction ? "the driver needs to fix something" : "not finished"} />
      </ul>

      {writable && (
        <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-5">
          {suspended ? button("unsuspend", "End suspension", "primary") : (
            <>
              {!isApproved && button("approve", "Approve driver", "primary", !documentsReady)}
              {!isApproved && !documentsReady && <p className="text-sm text-slate-600">Approve every required document first.</p>}
              {isApproved && button("unapprove", "Take back approval", "plain")}
              {button("suspend", "Suspend driver", "danger")}
            </>
          )}
          {driver.status !== "rejected" && !suspended && button("reject", "Reject application", "danger")}
        </div>
      )}
    </section>
  );
}
