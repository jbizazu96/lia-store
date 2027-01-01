import {newestAt, unsavedLines, type ChatLine, type PendingLine} from "@shared/utils/chat";
import {useIsFocused} from "expo-router";
import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {AppState} from "react-native";
import {
  getSupportMessages,
  listenToSupport,
  sendSupportMessage,
  type SupportMessages,
  type SupportSignal,
} from "@/services/support";

const NOTHING: SupportSignal = {messageAt: 0, changedAt: 0};

function savedLines(chat: SupportMessages | null): ChatLine[] {
  return chat?.messages.map(({id, fromLia, message, createdAt}) => (
    {id, side: fromLia ? "theirs" : "mine", sender: "", text: message, at: createdAt})) ?? [];
}

/* One conversation with LIA: loads it, follows new messages and shows what is written at once. */
export function useSupportChat(requestId: string) {
  const focused = useIsFocused();
  const [active, setActive] = useState(AppState.currentState !== "background");
  const [chat, setChat] = useState<SupportMessages | null>(null);
  const [failed, setFailed] = useState(false);
  const [signal, setSignal] = useState(NOTHING);
  const [pending, setPending] = useState<PendingLine[]>([]);
  const request = useRef(0);
  const written = useRef(0);

  const load = useCallback(async () => {
    const id = ++request.current;
    try {
      const result = await getSupportMessages(requestId);
      if (id !== request.current) return;
      setChat(result);
      setFailed(false);
    } catch (error) {
      if (id !== request.current) return;
      console.warn("Unable to load a conversation", error);
      setFailed(true);
    }
  }, [requestId]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => setActive(state === "active"));
    return () => subscription.remove();
  }, []);

  /* Only while the customer looks, because loading it also tells LIA that it was seen. */
  const looking = focused && active;
  const live = looking && chat?.conversation.channel !== "email";
  useEffect(() => live ? listenToSupport(requestId, setSignal) : undefined, [live, requestId]);

  const saved = useMemo(() => savedLines(chat), [chat]);
  /* Changes when someone comes back, when a message arrives, and when LIA finishes the chat. */
  const news = signal.messageAt > newestAt(saved) ? signal.messageAt : 0;
  useEffect(() => {
    if (looking) void load();
  }, [looking, load, news, signal.changedAt]);

  async function deliver(line: PendingLine) {
    const mark = (state: PendingLine["state"]) =>
      setPending((current) => current.map((item) => item.id === line.id ? {...item, state} : item));
    mark("sending");
    try {
      await sendSupportMessage(requestId, line.text);
      mark("sent");
    } catch (error) {
      console.warn("Unable to send a message", error);
      mark("failed");
    }
    /* Also after a failure: it may have arrived anyway. */
    await load();
  }

  function write(text: string) {
    written.current += 1;
    const line: PendingLine = {
      id: `writing-${written.current}`, text, side: "mine", state: "sending", after: newestAt(saved),
    };
    setPending((current) => [...current, line]);
    void deliver(line);
  }

  const unsaved = unsavedLines(pending, saved);
  const lines: ChatLine[] = [
    ...saved,
    ...unsaved.map(({id, text, side, state}): ChatLine => (
      {id, text, side, sender: "", at: null, ...(state === "sent" ? {} : {state})})),
  ];

  return {
    conversation: chat?.conversation,
    lines,
    failed,
    load,
    write,
    retry: (id: string) => {
      const line = unsaved.find((item) => item.id === id);
      if (line) void deliver(line);
    },
  };
}
