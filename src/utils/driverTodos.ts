import type {DriverDocumentStatus, DriverWorkspaceSummary} from "@/types/driverWorkspace";

export interface DriverTodo {
  id: string;
  /** fix: the driver must act. soon: a document ends soon. wait: LIA is checking it. */
  kind: "fix" | "soon" | "wait";
  title: string;
  note: string;
}

const REMIND_DAYS = 30;
const DAY_MS = 86_400_000;

/* The server's names, as a driver says them. */
const NAMES: Record<string, string> = {
  "Driver license": "driver’s license",
  "Vehicle insurance": "insurance",
  "Vehicle registration": "registration",
};

/** Whole days until a saved date such as 2027-01-10, counted from the driver's own today. */
export function daysUntil(date: string, now = new Date()): number | null {
  const [year, month, day] = date.split("-").map(Number);
  const end = Date.UTC(year, month - 1, day);
  if (Number.isNaN(end)) return null;
  return Math.round((end - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / DAY_MS);
}

function documentTodo(document: DriverDocumentStatus, now: Date): DriverTodo | null {
  const name = NAMES[document.label] ?? document.label.toLowerCase();
  const todo = (kind: DriverTodo["kind"], title: string, note: string) => ({id: document.label, kind, title, note});
  const days = document.expirationDate ? daysUntil(document.expirationDate, now) : null;

  if (document.reviewStatus === "missing") return todo("fix", `Add your ${name}`, "LIA needs a clear photo of it.");
  if (document.reviewStatus === "rejected") return todo("fix", `Send your ${name} again`, "LIA couldn’t approve the last photo.");
  if (document.reviewStatus === "expired" || (days !== null && days < 0)) return todo("fix", `Your ${name} has ended`, "Add the new one.");
  if (document.reviewStatus === "pending") return todo("wait", `LIA is checking your ${name}`, "You don’t need to do anything.");
  if (days === null || days > REMIND_DAYS) return null;
  const when = days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
  return todo("soon", `Your ${name} ends ${when}`, "Add the new one before then.");
}

function bankTodo(stripe: DriverWorkspaceSummary["stripe"]): DriverTodo | null {
  if (!stripe.status || stripe.status === "not_started") {
    return {id: "bank", kind: "fix", title: "Connect your bank", note: "LIA needs it to pay you."};
  }
  if (stripe.requiresAction) return {id: "bank", kind: "fix", title: "Finish your bank details", note: "Stripe needs more information to pay you."};
  if (!stripe.payoutsEnabled) return {id: "bank", kind: "wait", title: "Stripe is checking your bank details", note: "Your pay is sent after that."};
  return null;
}

/** What a driver should know or do, most important first. */
export function driverTodos({documents, stripe}: Pick<DriverWorkspaceSummary, "documents" | "stripe">, now = new Date()): DriverTodo[] {
  const order = {fix: 0, soon: 1, wait: 2};
  return [...documents.map((document) => documentTodo(document, now)), bankTodo(stripe)]
    .filter((todo) => todo !== null)
    .sort((first, second) => order[first.kind] - order[second.kind]);
}
