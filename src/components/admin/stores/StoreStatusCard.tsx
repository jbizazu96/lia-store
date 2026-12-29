import {ActionButton, CheckRow, StateRow} from "@/components/admin/review/ReviewParts";
import type {AdminStoreApplicationDetail} from "@/types/adminWorkspace";

export type StoreAction = "approve" | "unapprove" | "activate" | "deactivate" | "suspend" | "unsuspend" | "reject";

interface StoreStatusCardProps {
  store: AdminStoreApplicationDetail;
  writable: boolean;
  /** The action being saved, if any. */
  busy: string;
  onAction: (action: StoreAction) => void;
}

export function StoreStatusCard({store, writable, busy, onAction}: StoreStatusCardProps) {
  const {isApproved, isActive, stripe, merchantAgreement} = store;
  const suspended = store.status === "suspended";
  const required = store.documents.filter((document) => document.required);
  const approvedCount = required.filter(({review}) => review.reviewStatus === "approved").length;
  const paymentsReady = stripe.accountStatus === "complete" && stripe.transfersEnabled;
  /* The server refuses both steps without the agreement, and going live without payments. */
  const blocker = !merchantAgreement.accepted
    ? "The owner must accept the merchant agreement first."
    : isApproved && !isActive && !paymentsReady
      ? "The store must finish its Stripe setup first."
      : "";

  const button = (action: StoreAction, label: string, tone: "primary" | "plain" | "danger", disabled = false) => (
    <ActionButton label={label} tone={tone} busy={busy === action} disabled={busy !== "" || disabled} onClick={() => onAction(action)} />
  );

  return (
    <section aria-labelledby="status-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5">
      <h2 id="status-heading" className="text-base font-semibold text-slate-900">Store status</h2>
      <ul className="mt-4 space-y-3.5">
        <StateRow on={isApproved} label={isApproved ? "Approved" : "Not approved"} note={isApproved ? "The owner can use the store app" : "The owner can’t use the store app"} />
        <StateRow on={isActive} label={isActive ? "On the marketplace" : "Not on the marketplace"} note={isActive ? "Customers can see it and order" : "Customers can’t see it"} />
      </ul>

      <ul aria-label="What the store has finished" className="mt-5 space-y-2.5 border-t border-slate-100 pt-5">
        <CheckRow done={approvedCount === required.length} label="Documents" note={required.length === 0 ? "none required" : `${approvedCount} of ${required.length} approved`} />
        <CheckRow done={merchantAgreement.accepted} label="Merchant agreement" note={!merchantAgreement.accepted ? "not accepted" : merchantAgreement.manualSignatureRequired ? "accepted, paper copy still needed" : "accepted"} />
        <CheckRow done={paymentsReady} label="Stripe payments" note={paymentsReady ? stripe.payoutsEnabled ? "ready" : "ready, bank payouts not on yet" : stripe.requiresAction ? "the owner needs to fix something" : "not finished"} />
      </ul>

      {writable && (
        <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-5">
          {suspended ? button("unsuspend", "End suspension", "primary") : (
            <>
              {!isApproved && button("approve", "Approve store", "primary", blocker !== "")}
              {isApproved && !isActive && button("activate", "Show to customers", "primary", blocker !== "")}
              {(!isApproved || !isActive) && blocker && <p className="text-sm text-slate-600">{blocker}</p>}
              {isActive && button("deactivate", "Hide from customers", "plain")}
              {isApproved && button("unapprove", "Take back approval", "plain")}
              {button("suspend", "Suspend store", "danger")}
            </>
          )}
          {store.status !== "rejected" && !suspended && button("reject", "Reject application", "danger")}
        </div>
      )}
    </section>
  );
}
