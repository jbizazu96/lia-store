/** How a support conversation stands, in the admin's words. */
export function supportStatus(status: string): {label: string; color: string} {
  if (status === "responded") return {label: "Answered", color: "bg-green-100 text-green-800"};
  if (status === "resolved") return {label: "Done", color: "bg-slate-200 text-slate-800"};
  return {label: "Waiting for you", color: "bg-orange-100 text-orange-800"};
}

export const isWaitingSupport = (status: string): boolean => status === "open" || status === "in_review";

const OWNER_LABELS: Record<string, string> = {store: "Store", driver: "Driver", customer: "Customer", public: "Website visitor"};

export function supportOwnerLabel(ownerType: string): string {
  return OWNER_LABELS[ownerType] ?? "Account";
}

/** How LIA answers: in the chat, or by email. People choose it when they write. */
export type SupportChannel = "chat" | "email";

/** "#1001", or nothing while a number isn't known. */
export const supportNumberText = (number: number | null): string => number === null ? "" : `#${number}`;

export const SUPPORT_TOPICS = [
  {value: "account", label: "Account"},
  {value: "orders", label: "Orders"},
  {value: "payments", label: "Payments or payouts"},
  {value: "delivery", label: "Delivery"},
  {value: "technical", label: "Technical problem"},
  {value: "other", label: "Something else"},
] as const;

export function supportTopic(reason: string): string {
  return SUPPORT_TOPICS.find(({value}) => value === reason)?.label ?? "Question";
}
