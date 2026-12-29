import {CheckCircle, Eye, Inbox, MessageSquareReply, type LucideIcon} from "lucide-react";

/** Every support request status, in the order a request moves through them. */
export const SUPPORT_STATUSES: Array<{value: string; label: string; color: string; icon: LucideIcon}> = [
  {value: "open", label: "Open", color: "bg-orange-100 text-orange-800", icon: Inbox},
  {value: "in_review", label: "In review", color: "bg-blue-100 text-blue-800", icon: Eye},
  {value: "responded", label: "Responded", color: "bg-purple-100 text-purple-800", icon: MessageSquareReply},
  {value: "resolved", label: "Resolved", color: "bg-green-100 text-green-800", icon: CheckCircle},
];

const OWNER_LABELS: Record<string, string> = {store: "Store", driver: "Driver", public: "Website visitor"};

export function supportOwnerLabel(ownerType: string): string {
  return OWNER_LABELS[ownerType] ?? "Account";
}

/** How a reply sent from the support page reaches the person who asked. */
export function supportReplyDelivery(ownerType: string): string {
  if (ownerType === "public") return "They get your full reply by email.";
  return `The ${ownerType === "driver" ? "driver" : "store"} gets a notification, and your full reply by email.`;
}
