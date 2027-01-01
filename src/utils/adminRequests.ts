import {supportStatus, supportTopic} from "@/config/supportStatus";
import {REQUEST_TYPES} from "@/config/requestTypes";
import type {AdminRequestListItem, AdminRequestType} from "@/types/adminWorkspace";
import {DELETION_EFFECTS, deletionReason, deletionStatus} from "@/utils/accountDeletions";
import {CLAIM_STATUSES, claimReasonLabel} from "@/utils/refundClaims";

/** What the Requests page shows, as its address says. */
export interface RequestsView {
  type: AdminRequestType | null;
  /** "history" is support that LIA finished. */
  view: "waiting" | "answered" | "history";
}

const EVERYTHING: RequestsView = {type: null, view: "waiting"};

export function requestsView(params: Pick<URLSearchParams, "get">): RequestsView {
  const view = params.get("view");
  if (view === "history") return {type: null, view};
  return {
    type: REQUEST_TYPES.find(({type}) => type === params.get("type"))?.type ?? null,
    view: view === "answered" ? view : "waiting",
  };
}

function query({type, view}: RequestsView): string {
  const params = new URLSearchParams();
  if (view !== "waiting") params.set("view", view);
  if (type && view !== "history") params.set("type", type);
  return params.size ? `?${params}` : "";
}

export const requestsAddress = (view: RequestsView): string => `/requests${query(view)}`;

/** A request's own page. It keeps the list's filters, for the way back. */
export const requestAddress = ({type, id}: Pick<AdminRequestListItem, "type" | "id">, view: RequestsView = EVERYTHING): string =>
  `/requests/${type}/${encodeURIComponent(id)}${query(view)}`;

export function requestName({type, name, ownerType, status}: AdminRequestListItem): string {
  if (name) return name;
  if (type !== "deletion") return "Someone";
  if (status === "completed") return "Deleted account";
  return DELETION_EFFECTS[ownerType as keyof typeof DELETION_EFFECTS]?.account ?? "Account";
}

/** What someone wants, in one line. */
export function requestWish({type, reason, message}: AdminRequestListItem): string {
  if (type === "support") return message || supportTopic(reason);
  if (type === "refund") return [`Wants money back: ${claimReasonLabel(reason).toLowerCase()}`, message].filter(Boolean).join(". ");
  return `Wants to delete the account: ${deletionReason(reason).toLowerCase()}`;
}

export function requestStatus({type, status}: Pick<AdminRequestListItem, "type" | "status">): {label: string; color: string} {
  if (type === "support") return supportStatus(status);
  if (type === "deletion") return deletionStatus(status);
  return CLAIM_STATUSES.find(({value}) => value === status) ?? {label: "Closed", color: "bg-slate-200 text-slate-800"};
}

/** The one to open after this one: the next in the line, or the first when this was the last. */
export function nextRequest(waiting: AdminRequestListItem[], {type, id}: Pick<AdminRequestListItem, "type" | "id">): AdminRequestListItem | null {
  const isThis = (item: AdminRequestListItem) => item.type === type && item.id === id;
  const after = waiting.slice(waiting.findIndex(isThis) + 1);
  return after[0] ?? waiting.find((item) => !isThis(item)) ?? null;
}
