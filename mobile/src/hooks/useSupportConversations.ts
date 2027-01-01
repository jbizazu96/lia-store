import {useFocusEffect} from "expo-router";
import {useCallback, useRef, useState} from "react";
import {getSupportConversations, type SupportConversation, type SupportView} from "@/services/support";

/* The customer's questions to LIA. Looks again each time the page is opened. */
export function useSupportConversations(view: SupportView) {
  const [conversations, setConversations] = useState<SupportConversation[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const request = useRef(0);
  const loadingMore = useRef(false);

  const reload = useCallback(async () => {
    const id = ++request.current;
    try {
      const result = await getSupportConversations(view);
      if (id !== request.current) return;
      setConversations(result.conversations);
      setCursor(result.nextCursor);
      setFailed(false);
    } catch (error) {
      if (id !== request.current) return;
      console.warn("Unable to load support questions", error);
      setFailed(true);
    }
  }, [view]);

  useFocusEffect(useCallback(() => {
    void reload();
    return () => { request.current += 1; };
  }, [reload]));

  async function loadMore() {
    if (!cursor || loadingMore.current) return;
    loadingMore.current = true;
    const id = request.current;
    try {
      const result = await getSupportConversations(view, cursor);
      if (id !== request.current) return;
      setConversations((current) => {
        const known = new Set(current?.map((item) => item.id));
        return [...current ?? [], ...result.conversations.filter((item) => !known.has(item.id))];
      });
      setCursor(result.nextCursor);
    } catch (error) {
      console.warn("Unable to load older support questions", error);
    } finally {
      loadingMore.current = false;
    }
  }

  return {conversations, failed, hasMore: cursor !== null, loadMore, reload};
}
