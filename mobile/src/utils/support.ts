import type {SupportConversation, SupportTopic} from "@/services/support";

export const SUPPORT_TOPICS: [SupportTopic, string][] = [
  ["account", "My account"],
  ["orders", "Orders"],
  ["payments", "Payments"],
  ["delivery", "Delivery"],
  ["technical", "Something isn't working"],
  ["other", "Something else"],
];

/* "#1001 · Orders". The number is missing only while it isn't known. */
export function supportTitle({number, reason}: Pick<SupportConversation, "number" | "reason">): string {
  const topic = SUPPORT_TOPICS.find(([value]) => value === reason)?.[1] ?? "Question";
  return number === null ? topic : `#${number} · ${topic}`;
}

export function supportStanding({closed, channel, lastMessage}: SupportConversation): string {
  if (closed) return "Done";
  if (!lastMessage.fromLia) return "Waiting for LIA";
  return channel === "email" ? "LIA answered by email" : "LIA answered";
}
