import {useCallback, useEffect, useRef, useState} from "react";

export interface Page<Item, Cursor = string> {
  items: Item[];
  /* Where the next page starts. Null on the last one. */
  next: Cursor | null;
}

/** A long list, one page at a time, as in the app. Use it under a `key` that changes with what is asked. */
export function usePages<Item, Cursor = string>(load: (after: Cursor | null) => Promise<Page<Item, Cursor>>) {
  const latest = useRef(load);
  useEffect(() => { latest.current = load; });
  /* Null until the first page is here. */
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const after = useRef<Cursor | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);

  const ask = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      let page: Page<Item, Cursor>;
      do {
        page = await latest.current(after.current);
        if (!mounted.current) return;
        after.current = page.next;
        /* A page can be empty when everything on it is sold out. */
      } while (!page.items.length && page.next !== null);
      const {items: found, next} = page;
      setHasMore(next !== null);
      setItems((current) => [...(current ?? []), ...found]);
      setFailed(false);
    } catch (error) {
      console.warn("Unable to load a page of the list:", error);
      if (mounted.current) setFailed(true);
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void ask();
    return () => { mounted.current = false; };
  }, [ask]);

  const loadMore = async () => {
    setLoading(true);
    await ask();
    if (mounted.current) setLoading(false);
  };
  /* For what someone changes in the list. */
  const change = (next: (items: Item[]) => Item[]) => setItems((current) => current && next(current));
  return {items, failed, loading, hasMore, loadMore, change};
}
