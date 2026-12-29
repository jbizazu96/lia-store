"use client";

import {useCallback, useState} from "react";
import {ReasonDialog} from "@/components/admin/review/ReasonDialog";
import {ReviewDocumentCard} from "@/components/admin/review/ReviewDocumentCard";
import {ReviewFrame} from "@/components/admin/review/ReviewFrame";
import {ContactFacts, Fact, reviewCardClass} from "@/components/admin/review/ReviewParts";
import {ZoneAssignmentCard} from "@/components/admin/review/ZoneAssignmentCard";
import {StoreContractsCard} from "@/components/admin/stores/StoreContractsCard";
import {StoreKindCard} from "@/components/admin/stores/StoreKindCard";
import {StoreStatusCard, type StoreAction} from "@/components/admin/stores/StoreStatusCard";
import type {ReviewStatus} from "@/config/applicationStatus";
import {optionLabel, resolveStoreKind, STORE_KIND_CONFIG, type StoreKind} from "@/config/storeKinds";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import {formatStoreTime} from "@/services/store/storeSchedule";
import type {AdminReviewDocument, AdminStoreApplicationDetail} from "@/types/adminWorkspace";
import {sentenceLabel} from "@/utils/adminOrders";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

/** How long LIA usually takes to resize a new logo or banner. */
const IMAGE_PROCESSING_MS = 2_500;

const SIMPLE_ACTIONS = {
  approve: {done: "Store approved.", save: (id: string) => adminWorkspaceClientService.setStoreApproval(id, true)},
  activate: {done: "Customers can see this store now.", save: (id: string) => adminWorkspaceClientService.activateStore(id, true)},
  deactivate: {
    done: "The store is hidden from customers.",
    save: (id: string) => adminWorkspaceClientService.activateStore(id, false),
    ask: {title: "Hide this store?", message: "Customers won’t be able to see it or order from it. The owner keeps using the store app.", confirmLabel: "Hide store", cancelLabel: "Keep it visible"},
  },
  unapprove: {
    done: "Approval taken back.",
    save: (id: string) => adminWorkspaceClientService.setStoreApproval(id, false),
    ask: {title: "Take back approval?", message: "The owner loses access to the store app, and customers won’t be able to see the store.", confirmLabel: "Take back", cancelLabel: "Keep approval", destructive: true},
  },
  unsuspend: {
    done: "Suspension ended.",
    save: (id: string) => adminWorkspaceClientService.setStoreSuspension(id, false),
    ask: {title: "End the suspension?", message: "The store goes back to review. You still need to approve it and show it to customers.", confirmLabel: "End suspension", cancelLabel: "Keep suspended"},
  },
};

type ReasonTarget = "suspend" | "reject" | AdminReviewDocument;

function StoreFacts({store: {store, owner, merchantAgreement, storeKind}}: {store: AdminStoreApplicationDetail}) {
  const kind = STORE_KIND_CONFIG[resolveStoreKind(storeKind)];
  return (
    <section aria-labelledby="facts-heading" className={reviewCardClass}>
      <h2 id="facts-heading" className="text-base font-semibold text-slate-900">Store and owner</h2>
      {store.description && <p className="mt-2 whitespace-pre-line break-words text-sm text-slate-600">{store.description}</p>}
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <dl className="space-y-4">
          <ContactFacts email={store.email} phone={store.phone} address={store.address} />
          <Fact label="Business type">{store.businessType && optionLabel(kind.businessTypes, store.businessType)}</Fact>
          {kind.usesPrepTime && <Fact label="Food">{store.cuisineType && optionLabel(kind.cuisineTypes, store.cuisineType)}</Fact>}
          {kind.usesPrepTime && <Fact label="Usual prep time">{store.defaultPrepTimeMinutes ? `${store.defaultPrepTimeMinutes} minutes` : ""}</Fact>}
          <Fact label="Registered name">{store.registeredName}</Fact>
          <Fact label="Business structure">{store.businessStructure && (store.businessStructure.length <= 3 ? store.businessStructure.toUpperCase() : sentenceLabel(store.businessStructure))}</Fact>
        </dl>
        <dl className="space-y-4 border-t border-slate-100 pt-6 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <Fact label="Owner">{owner.name}</Fact>
          <ContactFacts email={owner.email} phone={owner.phone} address={owner.address} />
          {merchantAgreement.accepted && (
            <Fact label="Agreement accepted by">
              {merchantAgreement.representativeName || merchantAgreement.acceptedByEmail}{merchantAgreement.acceptedAt && ` on ${formatOrderDateOnly(new Date(merchantAgreement.acceptedAt))}`}
            </Fact>
          )}
        </dl>
      </div>
    </section>
  );
}

interface AdminStoreReviewViewProps {
  storeId: string;
  /** The list filters to go back to. */
  from: ReviewStatus | null;
  kind: StoreKind | null;
}

export function AdminStoreReviewView({storeId, from, kind}: AdminStoreReviewViewProps) {
  const writable = useAdminAccess().canWrite("stores");
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const review = useApplicationReview(useCallback(() => adminWorkspaceClientService.getStoreApplication(storeId), [storeId]));
  const {application: loaded, busy, setError, run, reload} = review;
  const [reasonTarget, setReasonTarget] = useState<ReasonTarget | null>(null);

  /* The server won't approve or show a store again until its owner accepts the current agreement. */
  const hardToUndo = loaded && !loaded.merchantAgreement.accepted
    ? " You can’t undo this until the owner accepts the merchant agreement."
    : "";

  const onAction = async (action: StoreAction) => {
    if (action === "suspend" || action === "reject") {
      setReasonTarget(action);
      return;
    }
    const step = SIMPLE_ACTIONS[action];
    if ("ask" in step && !await confirm({...step.ask, message: action === "unsuspend" ? step.ask.message : `${step.ask.message}${hardToUndo}`})) return;
    await run(action, () => step.save(storeId), step.done);
  };

  const saveReason = async (reason: string) => {
    if (reasonTarget === "suspend") await adminWorkspaceClientService.setStoreSuspension(storeId, true, reason);
    else if (reasonTarget === "reject") await adminWorkspaceClientService.decideApplication({type: "store", applicationId: storeId, decision: "rejected", reason});
    else if (reasonTarget) await adminWorkspaceClientService.decideDocument({type: "store", applicationId: storeId, documentKey: reasonTarget.key, decision: "rejected", reason});
    setReasonTarget(null);
    showSuccess(reasonTarget === "suspend" ? "Store suspended." : reasonTarget === "reject" ? "Application rejected." : "Document rejected.");
    await reload();
  };

  const replaceImage = async (field: "logo" | "banner", file: File) => {
    setError("");
    try {
      await adminWorkspaceClientService.uploadStoreBrandingImage({storeId, field, file});
      showSuccess(`New ${field} uploaded. It shows here in a moment.`);
      await new Promise((resolve) => window.setTimeout(resolve, IMAGE_PROCESSING_MS));
      await reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `The ${field} could not be uploaded.`);
    }
  };

  const backStatus = from ?? (loaded && loaded.status !== "draft" ? loaded.status : "pending_review");

  return (
    <>
      <ReviewFrame
        review={review}
        backHref={`/admin/store-applications?status=${backStatus}${kind ? `&kind=${kind}` : ""}`}
        backLabel="All stores"
        title={({store}) => store.name || "Unnamed store"}
        kind={({storeKind}) => STORE_KIND_CONFIG[resolveStoreKind(storeKind)].shortLabel}
        side={(store) => <StoreStatusCard store={store} writable={writable} busy={busy} onAction={(action) => void onAction(action)} />}
      >
        {(store) => <>
          <section aria-labelledby="documents-heading" className={reviewCardClass}>
            <h2 id="documents-heading" className="text-base font-semibold text-slate-900">Documents and photos</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {store.documents.map((document) => {
                const field = document.key === "logo" || document.key === "banner" ? document.key : null;
                return (
                  <ReviewDocumentCard
                    key={document.key}
                    document={document}
                    writable={writable}
                    busy={busy !== ""}
                    onApprove={() => void run(document.key, () => adminWorkspaceClientService.decideDocument({type: "store", applicationId: storeId, documentKey: document.key, decision: "approved"}), `${document.label} approved.`)}
                    onReject={() => setReasonTarget(document)}
                    onReplace={field ? (file) => replaceImage(field, file) : undefined}
                  />
                );
              })}
            </ul>
          </section>

          <StoreFacts store={store} />

          {store.store.schedule.length > 0 && (
            <section aria-labelledby="hours-heading" className={reviewCardClass}>
              <h2 id="hours-heading" className="text-base font-semibold text-slate-900">Opening hours</h2>
              <dl className="mt-3 grid gap-x-10 text-sm sm:grid-cols-2">
                {store.store.schedule.map((day) => (
                  <div key={day.day} className="flex justify-between gap-4 border-b border-slate-100 py-2.5">
                    <dt className="font-medium text-slate-900">{day.day}</dt>
                    <dd className="text-right text-slate-600">{day.isClosed ? "Closed" : `${formatStoreTime(day.open)} – ${formatStoreTime(day.close)}`}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <ZoneAssignmentCard
            key={JSON.stringify(store.zoneAssignment)}
            accountType="store"
            accountId={storeId}
            homeZoneId={store.zoneAssignment.homeZoneId}
            extraZoneIds={store.zoneAssignment.serviceZoneIds}
            writable={writable}
            onSaved={reload}
          />
          <StoreContractsCard storeId={storeId} writable={writable} />
          <StoreKindCard key={store.storeKind} store={store} writable={writable} onSaved={reload} />
        </>}
      </ReviewFrame>

      {reasonTarget && (
        <ReasonDialog
          title={reasonTarget === "suspend" ? "Suspend this store?" : reasonTarget === "reject" ? "Reject this application?" : `Reject the ${reasonTarget.label.toLowerCase()}?`}
          description={reasonTarget === "suspend"
            ? `The owner loses access to the store app, and customers can’t see the store. The owner will see your reason.${hardToUndo}`
            : reasonTarget === "reject"
              ? "The store won’t be approved or visible to customers. The owner will see your reason."
              : "Say what is wrong with it. You can still approve it later."}
          label="Reason"
          placeholder={reasonTarget === "suspend" ? "Why is the store suspended?" : "What needs to change?"}
          confirmLabel={reasonTarget === "suspend" ? "Suspend store" : "Reject"}
          onConfirm={saveReason}
          onClose={() => setReasonTarget(null)}
        />
      )}
    </>
  );
}
