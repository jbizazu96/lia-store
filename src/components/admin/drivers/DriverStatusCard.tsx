import {JoinCard} from "@/components/admin/review/JoinCard";
import {ActionButton} from "@/components/admin/review/ReviewParts";
import type {AdminDriverApplicationDetail} from "@/types/adminWorkspace";
import {driverSteps, isLiasTurn, nextStepWords} from "@/utils/applications";

export type DriverAction = "approve" | "unapprove" | "suspend" | "unsuspend" | "reject";

interface DriverStatusCardProps {
  driver: AdminDriverApplicationDetail;
  writable: boolean;
  /** The action being saved, if any. */
  busy: string;
  onAction: (action: DriverAction) => void;
}

function words(driver: AdminDriverApplicationDetail): {title: string; text: string} {
  const reason = typeof driver.applicationReview.reason === "string" ? driver.applicationReview.reason : "";
  if (driver.status === "suspended") return {title: "Suspended", text: "They can’t use the driver app."};
  if (driver.status === "rejected") return {title: "Rejected", text: reason ? `Your reason: ${reason}` : "They don’t drive for LIA."};
  if (isLiasTurn(driver.step)) return {title: "Your turn", text: driver.isApproved ? `${nextStepWords(driver)}. They can keep driving.` : driver.step === "approve" ? "Everything you need is here. You can approve this driver." : `${nextStepWords(driver)}.${driver.canApprove ? " You can already approve this driver." : ""}`};
  if (driver.step === "done") return {title: "Can drive for LIA", text: "Everything is done."};
  return {title: "Waiting for the driver", text: `${driver.step === "unsent" ? "They are still filling in the application" : `The driver ${nextStepWords(driver).replace(/^H/, "h")}`}.`};
}

export function DriverStatusCard({driver, writable, busy, onAction}: DriverStatusCardProps) {
  const {isApproved} = driver;
  const suspended = driver.status === "suspended";
  const button = (action: DriverAction, label: string, tone: "primary" | "plain" | "danger", disabled = false) => (
    <ActionButton label={label} tone={tone} busy={busy === action} disabled={busy !== "" || disabled} onClick={() => onAction(action)} />
  );

  return (
    <JoinCard
      {...words(driver)}
      steps={driverSteps(driver)}
      action={writable && (suspended ? button("unsuspend", "End suspension", "primary") : !isApproved && button("approve", "Approve driver", "primary", !driver.canApprove))}
      more={writable && !suspended && (
        <>
          {isApproved && button("unapprove", "Take back approval", "plain")}
          {driver.status !== "rejected" && button("reject", "Reject application", "danger")}
          {button("suspend", "Suspend driver", "danger")}
        </>
      )}
    />
  );
}
