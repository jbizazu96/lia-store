import {useCallback, useEffect, useRef, useState} from "react";
import {useBackOnline} from "@/hooks/useOnline";

export interface Page<Item, Cursor> {
  items: Item[];
  /* Where the next page starts. Null on the last one. */
  next: Cursor | null;
}

/*
 * A long list, one page at a time. Use it under a `key` that changes with what
 * is asked, so each question starts fresh.
 */
export function usePages<Item, Cursor>(load: (cursor: Cursor | null) => Promise<Page<Item, Cursor>>) {
  const latest = useRef(load);
  useEffect(() => { latest.current = load; });
  /* Null until the first page is here. */
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const cursor = useRef<Cursor | null>(null);
  const loading = useRef(false);
  const ended = useRef(false);
  const mounted = useRef(true);

  const loadMore = useCallback(async () => {
    if (loading.current || ended.current) return;
    loading.current = true;
    setFailed(false);
    try {
      let page: Page<Item, Cursor>;
      do {
        page = await latest.current(cursor.current);
        if (!mounted.current) return;
        cursor.current = page.next;
        /* A page can be empty when everything on it is sold out. */
      } while (!page.items.length && page.next !== null);
      const {items: found, next} = page;
      ended.current = next === null;
      setHasMore(next !== null);
      setItems((current) => [...(current ?? []), ...found]);
    } catch (error) {
      console.warn("Unable to load a page of the list", error);
      if (mounted.current) setFailed(true);
    } finally {
      loading.current = false;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void loadMore();
    return () => { mounted.current = false; };
  }, [loadMore]);

  useBackOnline(() => { if (failed) void loadMore(); });

  return {items, failed, hasMore, loadMore};
}
