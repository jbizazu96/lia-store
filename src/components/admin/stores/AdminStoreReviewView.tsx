"use client";

import {websiteName} from "@/utils/website";
import {useCallback, useState} from "react";
import {ReasonDialog} from "@/components/admin/review/ReasonDialog";
import {AccountPage, type AccountPart} from "@/components/admin/review/AccountPage";
import {ApplicationLine, ApplicationPill, StoreLogo} from "@/components/admin/review/ApplicationRows";
import {needsCheck, ReviewDocuments} from "@/components/admin/review/ReviewDocuments";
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
import {useNextApplication} from "@/hooks/useNextApplication";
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
      <h2 id="facts-heading" className="text-lg font-semibold text-slate-900">Store and owner</h2>
      {store.description && <p className="mt-2 whitespace-pre-line break-words text-sm text-slate-600">{store.description}</p>}
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <dl className="space-y-4">
          <ContactFacts email={store.email} phone={store.phone} address={store.address} />
          <Fact label="Business type">{store.businessType && optionLabel(kind.businessTypes, store.businessType)}</Fact>
          {kind.usesPrepTime && <Fact label="Food">{store.cuisineType && optionLabel(kind.cuisineTypes, store.cuisineType)}</Fact>}
          {kind.usesPrepTime && <Fact label="Usual prep time">{store.defaultPrepTimeMinutes ? `${store.defaultPrepTimeMinutes} minutes` : ""}</Fact>}
          {store.websiteUrl && <Fact label="Website"><a href={store.websiteUrl} target="_blank" rel="noreferrer" className="break-all underline underline-offset-2">{websiteName(store.websiteUrl)}</a></Fact>}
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

function OpeningHours({schedule}: {schedule: AdminStoreApplicationDetail["store"]["schedule"]}) {
  if (schedule.length === 0) return null;
  return (
    <section aria-labelledby="hours-heading" className={reviewCardClass}>
      <h2 id="hours-heading" className="text-lg font-semibold text-slate-900">Opening hours</h2>
      <dl className="mt-3 grid gap-x-10 text-sm sm:grid-cols-2">
        {schedule.map((day) => (
          <div key={day.day} className="flex justify-between gap-4 border-b border-slate-100 py-2.5">
            <dt className="font-medium text-slate-900">{day.day}</dt>
            <dd className="text-right text-slate-600">{day.isClosed ? "Closed" : `${formatStoreTime(day.open)} – ${formatStoreTime(day.close)}`}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** What to look for on each document. */
function documentHint({owner, store}: AdminStoreApplicationDetail, key: string): string {
  switch (key) {
    case "owner-photo-id": return `Is it clear and not expired? The name should be ${owner.name || "the owner’s"}.`;
    case "logo": return "Is it clear, and is it this store’s own logo? Customers see it on every order.";
    case "banner": return "Is it a clear picture that fits the store? It is at the top of the store’s page.";
    case "store-front": return `Can you see the front of the store? The sign should say ${store.name || "the store’s name"}.`;
    case "store-inside": return "Does it show the inside of this store?";
    case "food-permit": return `Is it not expired? It should be for ${store.registeredName || store.name || "this store"}.`;
    default: return "";
  }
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
  const next = useNextApplication("store", storeId, loaded?.status, loaded?.step);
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

  const partsOf = (store: AdminStoreApplicationDetail): AccountPart[] => [
    {id: "documents", label: "Documents", count: store.documents.filter(needsCheck).length, content: (
      <ReviewDocuments
        documents={store.documents}
        from="store"
        hintOf={(document) => documentHint(store, document.key)}
        writable={writable}
        busy={busy !== ""}
        onApprove={(document) => void run(document.key, () => adminWorkspaceClientService.decideDocument({type: "store", applicationId: storeId, documentKey: document.key, decision: "approved"}), `${document.label} approved.`)}
        onReject={setReasonTarget}
        replaceOf={({key}) => key === "logo" || key === "banner" ? (file) => replaceImage(key, file) : undefined}
      />
    )},
    {id: "about", label: "Store and owner", content: <><StoreFacts store={store} /><OpeningHours schedule={store.store.schedule} /></>},
    {id: "delivery", label: "Delivery zones", content: (
      <ZoneAssignmentCard
        key={JSON.stringify(store.zoneAssignment)}
        accountType="store"
        accountId={storeId}
        homeZoneId={store.zoneAssignment.homeZoneId}
        extraZoneIds={store.zoneAssignment.serviceZoneIds}
        writable={writable}
        onSaved={reload}
      />
    )},
    {id: "contracts", label: "Contracts and kind", content: (
      <>
        <StoreContractsCard storeId={storeId} writable={writable} />
        <StoreKindCard key={store.storeKind} store={store} writable={writable} onSaved={reload} />
      </>
    )},
  ];

  return (
    <>
      <AccountPage
        one="store"
        back={{href: `/store-applications?status=${backStatus}${kind ? `&kind=${kind}` : ""}`, label: "Stores"}}
        next={next}
        header={loaded && {
          picture: <StoreLogo url={loaded.logoUrl} restaurant={resolveStoreKind(loaded.storeKind) === "restaurant"} className="h-12 w-12 sm:h-14 sm:w-14" />,
          name: loaded.store.name || "Unnamed store",
          pill: <ApplicationPill status={loaded.status} />,
          line: <ApplicationLine application={loaded} kind={STORE_KIND_CONFIG[resolveStoreKind(loaded.storeKind)].shortLabel} />,
        }}
        failed={review.failed}
        onRetry={() => void reload()}
        error={review.error}
        side={loaded && <StoreStatusCard store={loaded} writable={writable} busy={busy} onAction={(action) => void onAction(action)} />}
        sideButton={loaded && writable && (loaded.canApprove || loaded.canShow) ? "Your decision" : null}
        parts={loaded ? partsOf(loaded) : []}
      />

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
