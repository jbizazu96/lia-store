import type {AdminApplicationListItem, AdminApplicationProgress, AdminApplicationStep, AdminDriverApplicationDetail, AdminStoreApplicationDetail} from "@/types/adminWorkspace";

/* Stores and drivers who join LIA, in plain words. */

export type ApplicationType = "store" | "driver";

const DAY_MS = 86_400_000;
/** From here on, a document that runs out is shown on the list. */
const SOON_DAYS = 30;

const some = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** True when nothing moves until LIA does something. */
export const isLiasTurn = (step: AdminApplicationStep): boolean => step === "check" || step === "approve";

/** What has to happen next. */
export function nextStepWords({step, toCheck}: Pick<AdminApplicationProgress, "step" | "toCheck">): string {
  switch (step) {
    case "unsent": return "Still filling in the application";
    case "check": return `${some(toCheck, "document")} to check`;
    case "approve": return "Ready to approve";
    case "documents": return "Has to send a document";
    case "agreement": return "Has to accept the merchant agreement";
    case "bank": return "Has to set up the bank account";
    case "show": return "Ready to show to customers";
    case "done": return "Everything is done";
  }
}

/** The heading a waiting store or driver belongs under. */
export function turnHeading(type: ApplicationType, step: AdminApplicationStep): string {
  if (isLiasTurn(step)) return "Your turn";
  return step === "unsent" ? "Not sent yet" : `Waiting for the ${type}`;
}

export interface JoinStep {
  label: string;
  note: string;
  done: boolean;
}

/** The documents that must be approved, and how many are. */
function documentsNote({documents}: AdminStoreApplicationDetail | AdminDriverApplicationDetail): string {
  const required = documents.filter((document) => document.required);
  const approved = required.filter(({review}) => review.reviewStatus === "approved").length;
  return required.length === 0 ? "None are required" : `${approved} of ${required.length} approved`;
}

export function storeSteps(store: AdminStoreApplicationDetail): JoinStep[] {
  const {merchantAgreement: agreement, stripe} = store;
  return [
    {label: "Application sent", note: "", done: store.step !== "unsent"},
    {label: "Documents and photos", note: documentsNote(store), done: store.documentsReady},
    {label: "Merchant agreement", note: !agreement.accepted ? "Not accepted yet" : agreement.manualSignatureRequired ? "Accepted, paper copy still needed" : "Accepted", done: agreement.accepted},
    {label: "Approved by LIA", note: store.isApproved ? "The owner can use the store app" : "", done: store.isApproved},
    {label: "Bank account", note: store.bankReady ? stripe.payoutsEnabled ? "Ready for payouts" : "Ready, bank payouts not on yet" : stripe.requiresAction ? "The owner has to fix something in Stripe" : "Not finished in Stripe", done: store.bankReady},
    {label: "Customers can order", note: store.isActive ? "" : "Customers can’t see it", done: store.isActive},
  ];
}

export function driverSteps(driver: AdminDriverApplicationDetail): JoinStep[] {
  return [
    {label: "Application sent", note: "", done: driver.step !== "unsent"},
    {label: "Documents", note: documentsNote(driver), done: driver.documentsReady},
    {label: "Bank account", note: driver.bankReady ? "Ready for payouts" : driver.stripe.requiresAction ? "The driver has to fix something in Stripe" : "Not finished in Stripe", done: driver.bankReady},
    {label: "Approved by LIA", note: driver.isApproved ? "Can use the driver app" : "", done: driver.isApproved},
  ];
}

/** Says when a document has run out or soon will. */
export function expiryWarning(first: AdminApplicationListItem["firstToExpire"], now = new Date()): {text: string; expired: boolean} | null {
  if (!first) return null;
  const end = new Date(`${first.date}T23:59:59`);
  const days = Math.floor((end.getTime() - now.getTime()) / DAY_MS);
  if (Number.isNaN(days) || days > SOON_DAYS) return null;
  const label = first.label.replace(/ \(.*\)$/, "");
  const expired = end.getTime() < now.getTime();
  return {text: expired ? `${label} expired` : days === 0 ? `${label} expires today` : `${label} expires in ${some(days, "day")}`, expired};
}
