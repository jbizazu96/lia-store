import {JoinCard} from "@/components/admin/review/JoinCard";
import {ActionButton} from "@/components/admin/review/ReviewParts";
import type {AdminStoreApplicationDetail} from "@/types/adminWorkspace";
import {isLiasTurn, nextStepWords, storeSteps} from "@/utils/applications";

export type StoreAction = "approve" | "unapprove" | "activate" | "deactivate" | "suspend" | "unsuspend" | "reject";

interface StoreStatusCardProps {
  store: AdminStoreApplicationDetail;
  writable: boolean;
  /** The action being saved, if any. */
  busy: string;
  onAction: (action: StoreAction) => void;
}

function words(store: AdminStoreApplicationDetail): {title: string; text: string} {
  const reason = typeof store.applicationReview.reason === "string" ? store.applicationReview.reason : "";
  if (store.status === "suspended") return {title: "Suspended", text: "The owner can’t use the store app, and customers can’t see the store."};
  if (store.status === "rejected") return {title: "Rejected", text: reason ? `Your reason: ${reason}` : "The store isn’t on LIA."};
  if (store.isActive) return {title: "Customers can order", text: store.toCheck > 0 ? `${nextStepWords(store)}.` : "The store is open on LIA."};
  if (store.canShow) return {title: "Ready for customers", text: "Everything is done. Show the store when you want."};
  if (isLiasTurn(store.step)) return {title: "Your turn", text: store.step === "approve" ? "Everything you need is here. You can approve the store." : store.canApprove ? `${nextStepWords(store)}. You can already approve the store; customers won’t see it yet.` : `${nextStepWords(store)}. Then you can approve the store.`};
  return {title: "Waiting for the store", text: `${store.step === "unsent" ? "The owner is still filling in the application" : `The owner ${nextStepWords(store).replace(/^H/, "h")}`}.${store.canApprove ? " You can already approve the store; customers won’t see it yet." : ""}`};
}

export function StoreStatusCard({store, writable, busy, onAction}: StoreStatusCardProps) {
  const {isApproved, isActive} = store;
  const suspended = store.status === "suspended";
  const button = (action: StoreAction, label: string, tone: "primary" | "plain" | "danger", disabled = false) => (
    <ActionButton label={label} tone={tone} busy={busy === action} disabled={busy !== "" || disabled} onClick={() => onAction(action)} />
  );

  return (
    <JoinCard
      {...words(store)}
      steps={storeSteps(store)}
      action={writable && (suspended ? button("unsuspend", "End suspension", "primary")
        : !isApproved ? button("approve", "Approve store", store.canApprove && !store.documentsReady ? "plain" : "primary", !store.canApprove)
          : !isActive && button("activate", "Show to customers", "primary", !store.canShow))}
      more={writable && !suspended && (
        <>
          {isActive && button("deactivate", "Hide from customers", "plain")}
          {isApproved && button("unapprove", "Take back approval", "plain")}
          {store.status !== "rejected" && button("reject", "Reject application", "danger")}
          {button("suspend", "Suspend store", "danger")}
        </>
      )}
    />
  );
}
