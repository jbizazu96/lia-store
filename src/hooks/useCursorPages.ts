"use client";

import {useCallback, useEffect, useRef, useState} from "react";

export interface CursorPage<Item, Cursor> {
  items: Item[];
  /** Where the next page starts, or null on the last page. */
  nextCursor: Cursor | null;
}

/**
 * Shows a server list one page at a time. A failed page change keeps the
 * current page on screen. Passing a new `fetchPage` starts again at page 1.
 * `lastPage` gives page 1 as it was last time, to show while it loads again.
 */
export function useCursorPages<Item, Cursor>(fetchPage: (cursor?: Cursor) => Promise<CursorPage<Item, Cursor>>, lastPage?: () => CursorPage<Item, Cursor> | null) {
  const [items, setItems] = useState<Item[]>([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failedPage, setFailedPage] = useState<number | null>(null);
  /* pageCursors[n] is where page n + 1 starts. */
  const pageCursors = useRef<Array<Cursor | undefined>>([undefined]);
  const requestId = useRef(0);

  const loadPage = useCallback(async (targetPage: number) => {
    const id = ++requestId.current;
    setLoading(true);
    setFailedPage(null);
    try {
      let shownPage = targetPage;
      let result = await fetchPage(pageCursors.current[shownPage - 1]);
      /* Deleting the last item on a page leaves it empty, so step back. */
      while (result.items.length === 0 && shownPage > 1 && id === requestId.current) {
        shownPage -= 1;
        result = await fetchPage(pageCursors.current[shownPage - 1]);
      }
      if (id !== requestId.current) return;
      pageCursors.current[shownPage] = result.nextCursor ?? undefined;
      setItems(result.items);
      setPage(shownPage);
      setHasNext(result.nextCursor !== null);
    } catch (error) {
      if (id !== requestId.current) return;
      console.error("Error loading a list page:", error);
      setFailedPage(targetPage);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [fetchPage]);

  useEffect(() => {
    pageCursors.current = [undefined];
    queueMicrotask(() => {
      const last = lastPage?.();
      if (last) {
        setItems(last.items);
        setPage(1);
        setHasNext(last.nextCursor !== null);
      }
      void loadPage(1);
    });
    return () => {
      requestId.current += 1;
    };
  }, [lastPage, loadPage]);

  return {items, setItems, page, hasNext, loading, failedPage, loadPage};
}
