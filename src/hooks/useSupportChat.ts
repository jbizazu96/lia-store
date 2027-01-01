import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {useSupportSignal} from "@/hooks/useSupportSignal";
import {newestAt, unsavedLines, type ChatLine, type PendingLine} from "@/utils/chat";

/* Coming back to the page loads the chat again, but not on every click between windows. */
const LOOK_AGAIN_MS = 30_000;

interface SupportChatOptions<Chat> {
  requestId: string;
  /** False for a conversation by email: nobody writes back here. */
  live: boolean;
  /** Both must be stable. */
  fetchChat: (requestId: string) => Promise<Chat>;
  linesOf: (chat: Chat) => ChatLine[];
  /** What was loaded a moment ago, to show first. */
  first?: () => Promise<Chat>;
}

/** One conversation: loads it, follows new messages and shows what is written at once. */
export function useSupportChat<Chat>({requestId, live, fetchChat, linesOf, first}: SupportChatOptions<Chat>) {
  const [chat, setChat] = useState<Chat | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState<PendingLine[]>([]);
  const signal = useSupportSignal(live ? requestId : null);
  const order = useRef(0);
  const askedAt = useRef(0);
  const firstRef = useRef(first);

  const ask = useCallback(async (load: () => Promise<Chat>) => {
    const id = ++order.current;
    askedAt.current = Date.now();
    try {
      const result = await load();
      if (id !== order.current) return;
      setChat(result);
      setFailed(false);
    } catch (error) {
      if (id !== order.current) return;
      console.error("Failed to load a conversation:", error);
      setFailed(true);
    }
  }, []);
  const load = useCallback(() => ask(() => fetchChat(requestId)), [ask, fetchChat, requestId]);

  useEffect(() => {
    queueMicrotask(() => void (firstRef.current ? ask(firstRef.current) : load()));
  }, [ask, load]);

  const saved = useMemo(() => chat ? linesOf(chat) : [], [chat, linesOf]);
  const newest = newestAt(saved);
  const behind = chat !== null && signal.messageAt > newest;

  /* Only while someone looks, because loading it also tells LIA that it was seen. */
  useEffect(() => {
    const look = () => {
      if (document.visibilityState === "visible" && (behind || Date.now() - askedAt.current > LOOK_AGAIN_MS)) void load();
    };
    if (behind) look();
    document.addEventListener("visibilitychange", look);
    window.addEventListener("focus", look);
    return () => {
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("focus", look);
    };
  }, [behind, load, signal.messageAt]);

  /* LIA finished the chat, or opened it again. The first answer may be from before it loaded, so it counts too. */
  useEffect(() => {
    if (signal.changedAt) queueMicrotask(() => void load());
  }, [load, signal.changedAt]);

  const deliver = async (line: PendingLine, save: () => Promise<unknown>) => {
    const mark = (state: PendingLine["state"]) => setPending((current) => current.map((item) => item.id === line.id ? {...item, state} : item));
    mark("sending");
    try {
      await save();
      mark("sent");
      await load();
      return true;
    } catch (error) {
      console.error("Failed to send a message:", error);
      mark("failed");
      /* It may have arrived anyway; then it is no longer shown as failed. */
      void load();
      return false;
    }
  };

  /** Shows the message at once and saves it. Resolves to false when that failed. */
  const write = (text: string, side: PendingLine["side"], save: () => Promise<unknown>) => {
    const line: PendingLine = {id: crypto.randomUUID(), text, side, state: "sending", after: newestAt(saved)};
    setPending((current) => [...current, line]);
    return deliver(line, save);
  };

  const unsaved = unsavedLines(pending, saved);
  const lines = [...saved, ...unsaved.map(({id, text, side, state}): ChatLine => ({id, text, side, sender: "", at: null, ...(state === "sent" ? {} : {state})}))];

  return {
    chat, lines, failed, load, write, seenAt: signal.ownerSeenAt,
    retry: (id: string, save: (line: PendingLine) => Promise<unknown>) => {
      const line = unsaved.find((item) => item.id === id);
      if (line) void deliver(line, () => save(line));
    },
  };
}
