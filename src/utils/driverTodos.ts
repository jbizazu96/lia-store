import type {DriverDocumentStatus, DriverWorkspaceSummary} from "@/types/driverWorkspace";

export interface DriverTodo {
  id: string;
  /** fix: the driver must act. soon: a document ends soon. wait: LIA is checking it. */
  kind: "fix" | "soon" | "wait";
  title: string;
  note: string;
  href: string;
}

export type DocumentState = "missing" | "refused" | "ended" | "checking" | "soon" | "approved";

const REMIND_DAYS = 30;
const DAY_MS = 86_400_000;

/* The server's names, as a driver says them. */
const NAMES: Record<string, string> = {
  "Driver license": "driver’s license",
  "Vehicle insurance": "insurance",
  "Vehicle registration": "registration",
};

export const documentName = (label: string): string => NAMES[label] ?? label.toLowerCase();

/** Whole days until a saved date such as 2027-01-10, counted from the driver's own today. */
export function daysUntil(date: string, now = new Date()): number | null {
  const [year, month, day] = date.split("-").map(Number);
  const end = Date.UTC(year, month - 1, day);
  if (Number.isNaN(end)) return null;
  return Math.round((end - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / DAY_MS);
}

export function documentState({reviewStatus, expirationDate}: DriverDocumentStatus, now = new Date()): DocumentState {
  const days = expirationDate ? daysUntil(expirationDate, now) : null;
  if (reviewStatus === "missing") return "missing";
  if (reviewStatus === "rejected") return "refused";
  if (reviewStatus === "expired" || (days !== null && days < 0)) return "ended";
  if (reviewStatus === "pending") return "checking";
  return days !== null && days <= REMIND_DAYS ? "soon" : "approved";
}

/** "today", "tomorrow" or "in 12 days". */
export function endsWhen(expirationDate: string, now = new Date()): string {
  const days = daysUntil(expirationDate, now);
  return days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
}

function documentTodo(document: DriverDocumentStatus, now: Date): DriverTodo | null {
  const name = documentName(document.label);
  const todo = (kind: DriverTodo["kind"], title: string, note: string) => ({id: document.label, kind, title, note, href: "/documents"});

  switch (documentState(document, now)) {
    case "missing": return todo("fix", `Add your ${name}`, "LIA needs a clear photo of it.");
    case "refused": return todo("fix", `Send your ${name} again`, "LIA couldn’t approve the last photo.");
    case "ended": return todo("fix", `Your ${name} has ended`, "Add the new one.");
    case "checking": return todo("wait", `LIA is checking your ${name}`, "You don’t need to do anything.");
    case "soon": return todo("soon", `Your ${name} ends ${endsWhen(document.expirationDate ?? "", now)}`, "Add the new one before then.");
    case "approved": return null;
  }
}

export function bankTodo(stripe: DriverWorkspaceSummary["stripe"]): DriverTodo | null {
  const todo = (kind: DriverTodo["kind"], title: string, note: string) => ({id: "bank", kind, title, note, href: "/settings/bank"});
  if (!stripe.status || stripe.status === "not_started") return todo("fix", "Connect your bank", "LIA needs it to pay you.");
  if (stripe.requiresAction) return todo("fix", "Finish your bank details", "Stripe needs more information to pay you.");
  if (!stripe.payoutsEnabled) return todo("wait", "Stripe is checking your bank details", "Your pay is sent after that.");
  return null;
}

/** What a driver should know or do, most important first. */
export function driverTodos({documents, stripe}: Pick<DriverWorkspaceSummary, "documents" | "stripe">, now = new Date()): DriverTodo[] {
  const order = {fix: 0, soon: 1, wait: 2};
  return [...documents.map((document) => documentTodo(document, now)), bankTodo(stripe)]
    .filter((todo) => todo !== null)
    .sort((first, second) => order[first.kind] - order[second.kind]);
}
