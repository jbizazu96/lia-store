"use client";

import {useCallback, useState} from "react";
import {DriverRadiusCard} from "@/components/admin/drivers/DriverRadiusCard";
import {DriverStatusCard, type DriverAction} from "@/components/admin/drivers/DriverStatusCard";
import {ReasonDialog} from "@/components/admin/review/ReasonDialog";
import {ReviewDocumentCard} from "@/components/admin/review/ReviewDocumentCard";
import {ReviewFrame} from "@/components/admin/review/ReviewFrame";
import {ContactFacts, Fact, reviewCardClass} from "@/components/admin/review/ReviewParts";
import {ZoneAssignmentCard} from "@/components/admin/review/ZoneAssignmentCard";
import type {ReviewStatus} from "@/config/applicationStatus";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminDriverApplicationDetail, AdminReviewDocument} from "@/types/adminWorkspace";
import {sentenceLabel} from "@/utils/adminOrders";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

/* Approval sets up Shipday, but nothing removes that access until the driver's account is deleted. */
const SHIPDAY_NOTE = "This doesn’t change their Shipday account, so update that in Shipday too.";

const SIMPLE_ACTIONS = {
  approve: {
    done: "Driver approved.",
    save: (id: string) => adminWorkspaceClientService.setDriverApproval(id, true),
    ask: {title: "Approve this driver?", message: "They can use the driver app right away, and LIA emails them. If they don’t have a Shipday account yet, LIA creates one and emails them the sign-in.", confirmLabel: "Approve driver", cancelLabel: "Not yet"},
  },
  unapprove: {
    done: "Approval taken back.",
    save: (id: string) => adminWorkspaceClientService.setDriverApproval(id, false),
    ask: {title: "Take back approval?", message: `The driver goes offline and loses access to the driver app. ${SHIPDAY_NOTE}`, confirmLabel: "Take back", cancelLabel: "Keep approval", destructive: true},
  },
  unsuspend: {
    done: "Suspension ended.",
    save: (id: string) => adminWorkspaceClientService.setDriverSuspension(id, false),
    ask: {title: "End the suspension?", message: "The driver goes back to review and is told about it. You still need to approve them.", confirmLabel: "End suspension", cancelLabel: "Keep suspended"},
  },
};

type ReasonTarget = "suspend" | "reject" | AdminReviewDocument;

function DriverFacts({driver: {profile, serviceArea, vehicle}}: {driver: AdminDriverApplicationDetail}) {
  const vehicleName = [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ");
  return (
    <section aria-labelledby="facts-heading" className={reviewCardClass}>
      <h2 id="facts-heading" className="text-base font-semibold text-slate-900">Driver and vehicle</h2>
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <dl className="space-y-4">
          <ContactFacts email={profile.email} phone={profile.phone} address={profile.address} />
          <Fact label="Date of birth">{profile.dateOfBirth && formatOrderDateOnly(new Date(`${profile.dateOfBirth}T12:00:00`))}</Fact>
          <Fact label="Wants to deliver in">{[serviceArea.city, serviceArea.state].filter(Boolean).join(", ")}</Fact>
        </dl>
        <dl className="space-y-4 border-t border-slate-100 pt-6 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <Fact label="Delivers by">{vehicle.deliveryMethod && sentenceLabel(vehicle.deliveryMethod)}</Fact>
          <Fact label="Vehicle">{vehicleName}</Fact>
          <Fact label="Color">{vehicle.color}</Fact>
          <Fact label="License plate">{[vehicle.licensePlate, vehicle.registrationState && `(${vehicle.registrationState})`].filter(Boolean).join(" ")}</Fact>
        </dl>
      </div>
    </section>
  );
}

interface AdminDriverReviewViewProps {
  driverId: string;
  /** The list status to go back to. */
  from: ReviewStatus | null;
}

export function AdminDriverReviewView({driverId, from}: AdminDriverReviewViewProps) {
  const writable = useAdminAccess().canWrite("drivers");
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const review = useApplicationReview(useCallback(() => adminWorkspaceClientService.getDriverApplication(driverId), [driverId]));
  const {application, busy, run, reload} = review;
  const [reasonTarget, setReasonTarget] = useState<ReasonTarget | null>(null);

  const onAction = async (action: DriverAction) => {
    if (action === "suspend" || action === "reject") {
      setReasonTarget(action);
      return;
    }
    const step = SIMPLE_ACTIONS[action];
    if (await confirm(step.ask)) await run(action, () => step.save(driverId), step.done);
  };

  const saveReason = async (reason: string) => {
    if (reasonTarget === "suspend") await adminWorkspaceClientService.setDriverSuspension(driverId, true, reason);
    else if (reasonTarget === "reject") await adminWorkspaceClientService.decideApplication({type: "driver", applicationId: driverId, decision: "rejected", reason});
    else if (reasonTarget) await adminWorkspaceClientService.decideDocument({type: "driver", applicationId: driverId, documentKey: reasonTarget.key, decision: "rejected", reason});
    setReasonTarget(null);
    showSuccess(reasonTarget === "suspend" ? "Driver suspended." : reasonTarget === "reject" ? "Application rejected." : "Document rejected.");
    await reload();
  };

  const backStatus = from ?? (application && application.status !== "draft" ? application.status : "pending_review");

  return (
    <>
      <ReviewFrame
        review={review}
        backHref={`/admin/driver-applications?status=${backStatus}`}
        backLabel="All drivers"
        title={({profile}) => profile.name || "Unnamed driver"}
        side={(driver) => <DriverStatusCard driver={driver} writable={writable} busy={busy} onAction={(action) => void onAction(action)} />}
      >
        {(driver) => <>
          <section aria-labelledby="documents-heading" className={reviewCardClass}>
            <h2 id="documents-heading" className="text-base font-semibold text-slate-900">Documents</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {driver.documents.map((document) => (
                <ReviewDocumentCard
                  key={document.key}
                  document={document}
                  writable={writable}
                  busy={busy !== ""}
                  onApprove={() => void run(document.key, () => adminWorkspaceClientService.decideDocument({type: "driver", applicationId: driverId, documentKey: document.key, decision: "approved"}), `${document.label} approved.`)}
                  onReject={() => setReasonTarget(document)}
                />
              ))}
            </ul>
          </section>
          <DriverFacts driver={driver} />
          <DriverRadiusCard key={`radius-${driver.serviceArea.approvedRadiusMiles}`} driver={driver} writable={writable} onSaved={reload} />
          <ZoneAssignmentCard
            key={JSON.stringify(driver.zoneAssignment)}
            accountType="driver"
            accountId={driverId}
            homeZoneId={driver.zoneAssignment.homeZoneId}
            extraZoneIds={driver.zoneAssignment.serviceZoneIds}
            writable={writable}
            onSaved={reload}
          />
        </>}
      </ReviewFrame>

      {reasonTarget && (
        <ReasonDialog
          title={reasonTarget === "suspend" ? "Suspend this driver?" : reasonTarget === "reject" ? "Reject this application?" : "Reject this document?"}
          description={reasonTarget === "suspend"
            ? `The driver goes offline, loses access to the driver app and sees your reason. ${SHIPDAY_NOTE}`
            : reasonTarget === "reject"
              ? `The driver won’t be approved. LIA emails them your reason so they can fix it.${application?.isApproved ? ` ${SHIPDAY_NOTE}` : ""}`
              : `LIA emails the driver your reason for rejecting “${reasonTarget.label}”, so they can upload it again.`}
          label="Reason"
          placeholder={reasonTarget === "suspend" ? "Why is the driver suspended?" : "What needs to change?"}
          confirmLabel={reasonTarget === "suspend" ? "Suspend driver" : "Reject"}
          onConfirm={saveReason}
          onClose={() => setReasonTarget(null)}
        />
      )}
    </>
  );
}
