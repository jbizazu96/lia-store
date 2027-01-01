"use client";

import {useCallback, useState} from "react";
import {DriverRadiusCard} from "@/components/admin/drivers/DriverRadiusCard";
import {DriverStatusCard, type DriverAction} from "@/components/admin/drivers/DriverStatusCard";
import {ReasonDialog} from "@/components/admin/review/ReasonDialog";
import {RequestFace} from "@/components/admin/requests/RequestParts";
import {AccountPage, type AccountPart} from "@/components/admin/review/AccountPage";
import {ApplicationLine, ApplicationPill} from "@/components/admin/review/ApplicationRows";
import {needsCheck, ReviewDocuments} from "@/components/admin/review/ReviewDocuments";
import {ContactFacts, Fact, reviewCardClass} from "@/components/admin/review/ReviewParts";
import {ZoneAssignmentCard} from "@/components/admin/review/ZoneAssignmentCard";
import type {ReviewStatus} from "@/config/applicationStatus";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {useNextApplication} from "@/hooks/useNextApplication";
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

const birthday = (value: string) => value && formatOrderDateOnly(new Date(`${value}T12:00:00`));
const plate = ({vehicle}: AdminDriverApplicationDetail) => [vehicle.licensePlate, vehicle.registrationState && `(${vehicle.registrationState})`].filter(Boolean).join(" ");
const vehicleName = ({vehicle}: AdminDriverApplicationDetail) => [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ") || (vehicle.deliveryMethod && sentenceLabel(vehicle.deliveryMethod));

/** What to look for on each document. */
function documentHint(driver: AdminDriverApplicationDetail, key: string): string {
  const {name, dateOfBirth} = driver.profile;
  const car = vehicleName(driver) || "the driver’s vehicle";
  switch (key) {
    case "drivers-license": return `Is it clear? The name should be ${name || "the driver’s"}${dateOfBirth ? `, born ${birthday(dateOfBirth)}` : ""}.`;
    case "vehicle-insurance": return `Is it clear? It should cover ${car}.`;
    case "vehicle-registration": return `Is it clear? It should say ${[car, plate(driver) && `plate ${plate(driver)}`].filter(Boolean).join(", ")}.`;
    default: return "";
  }
}

function DriverFacts({driver}: {driver: AdminDriverApplicationDetail}) {
  const {profile, serviceArea, vehicle} = driver;
  return (
    <section aria-labelledby="facts-heading" className={reviewCardClass}>
      <h2 id="facts-heading" className="text-lg font-semibold text-slate-900">Driver and vehicle</h2>
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <dl className="space-y-4">
          <ContactFacts email={profile.email} phone={profile.phone} address={profile.address} />
          <Fact label="Date of birth">{birthday(profile.dateOfBirth)}</Fact>
          <Fact label="Wants to deliver in">{[serviceArea.city, serviceArea.state].filter(Boolean).join(", ")}</Fact>
        </dl>
        <dl className="space-y-4 border-t border-slate-100 pt-6 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <Fact label="Delivers by">{vehicle.deliveryMethod && sentenceLabel(vehicle.deliveryMethod)}</Fact>
          <Fact label="Vehicle">{[vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ")}</Fact>
          <Fact label="Color">{vehicle.color}</Fact>
          <Fact label="License plate">{plate(driver)}</Fact>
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
  const next = useNextApplication("driver", driverId, application?.status, application?.step);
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

  const partsOf = (driver: AdminDriverApplicationDetail): AccountPart[] => [
    {id: "documents", label: "Documents", count: driver.documents.filter(needsCheck).length, content: (
      <ReviewDocuments
        documents={driver.documents}
        from="driver"
        hintOf={(document) => documentHint(driver, document.key)}
        writable={writable}
        busy={busy !== ""}
        onApprove={(document) => void run(document.key, () => adminWorkspaceClientService.decideDocument({type: "driver", applicationId: driverId, documentKey: document.key, decision: "approved"}), `${document.label} approved.`)}
        onReject={setReasonTarget}
      />
    )},
    {id: "about", label: "Driver and vehicle", content: <DriverFacts driver={driver} />},
    {id: "area", label: "Where they deliver", content: (
      <>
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
      </>
    )},
  ];

  return (
    <>
      <AccountPage
        one="driver"
        back={{href: `/driver-applications?status=${backStatus}`, label: "Drivers"}}
        next={next}
        header={application && {
          picture: <RequestFace name={application.profile.name} />,
          name: application.profile.name || "Unnamed driver",
          pill: <ApplicationPill status={application.status} />,
          line: <ApplicationLine application={application} kind={vehicleName(application)} />,
        }}
        failed={review.failed}
        onRetry={() => void reload()}
        error={review.error}
        side={application && <DriverStatusCard driver={application} writable={writable} busy={busy} onAction={(action) => void onAction(action)} />}
        sideButton={application && writable && application.canApprove ? "Your decision" : null}
        parts={application ? partsOf(application) : []}
      />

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
