import {useEffect, useState} from "react";
import {doc, onSnapshot, Timestamp} from "firebase/firestore";
import {db} from "@/lib/firebase";

export interface SupportSignal {
  /** When the newest message was written, or 0. */
  messageAt: number;
  /** When LIA last finished the chat or opened it again, or 0. */
  changedAt: number;
  /** When the other person last saw an answer, or 0. */
  ownerSeenAt: number;
}

const NOTHING: SupportSignal = {messageAt: 0, changedAt: 0, ownerSeenAt: 0};
const millis = (value: unknown) => value instanceof Timestamp ? value.toMillis() : 0;

/**
 * Follows one tiny document that says only when a chat has something new, never
 * what. Null for a conversation by email. Without it, the chat still works: it
 * loads again when someone comes back to the page.
 */
export function useSupportSignal(requestId: string | null): SupportSignal {
  const [signal, setSignal] = useState(NOTHING);

  useEffect(() => {
    if (!requestId) return;
    return onSnapshot(
      doc(db, "supportSignals", requestId),
      (snapshot) => setSignal({messageAt: millis(snapshot.get("messageAt")), changedAt: millis(snapshot.get("changedAt")), ownerSeenAt: millis(snapshot.get("ownerSeenAt"))}),
      (error) => console.error("The chat can't follow new messages:", error),
    );
  }, [requestId]);

  return signal;
}
