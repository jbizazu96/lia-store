import {useCallback, useEffect, useRef, useState} from "react";

export interface ListBatch<Item> {
  items: Item[];
  /** Where the next batch starts, or null when there is no more. */
  nextCursor: string | null;
}

/** A server list fetched in batches. Passing a new `fetchBatch` starts again. */
export function useListBatches<Item>(fetchBatch: (cursor?: string) => Promise<ListBatch<Item>>) {
  const [items, setItems] = useState<Item[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const requestId = useRef(0);

  /** Resolves to false when the batch failed or a newer request replaced it. */
  const load = useCallback(async (cursor?: string): Promise<boolean> => {
    const id = ++requestId.current;
    setLoading(true);
    setFailed(false);
    try {
      const result = await fetchBatch(cursor);
      if (id !== requestId.current) return false;
      setItems((current) => cursor ? [...current, ...result.items] : result.items);
      setNextCursor(result.nextCursor);
      return true;
    } catch (error) {
      if (id !== requestId.current) return false;
      console.error("Failed to load a list:", error);
      if (!cursor) {
        setItems([]);
        setNextCursor(null);
      }
      setFailed(true);
      return false;
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [fetchBatch]);

  useEffect(() => {
    queueMicrotask(() => void load());
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  return {
    items,
    setItems,
    loading,
    failed,
    hasMore: nextCursor !== null,
    loadMore: () => load(nextCursor ?? undefined),
    reload: () => load(),
  };
}
