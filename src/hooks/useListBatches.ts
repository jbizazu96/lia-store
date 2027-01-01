import {useCallback, useEffect, useRef, useState} from "react";
import {forgetStoreData} from "@/services/store/storeData";

export interface ListBatch<Item> {
  items: Item[];
  /** Where the next batch starts, or null when there is no more. */
  nextCursor: string | null;
}

/**
 * A server list fetched in batches. Passing a new `fetchBatch` starts again; null empties the list.
 * `lastBatch` gives the first rows as they were last time, to show while they load again. Both must be stable.
 */
export function useListBatches<Item>(fetchBatch: ((cursor?: string) => Promise<ListBatch<Item>>) | null, lastBatch?: () => ListBatch<Item> | null) {
  const [items, setItems] = useState<Item[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(fetchBatch !== null);
  const [failed, setFailed] = useState(false);
  const requestId = useRef(0);

  /** Resolves to false when the batch failed or a newer request replaced it. */
  const load = useCallback(async (cursor?: string): Promise<boolean> => {
    const id = ++requestId.current;
    if (!fetchBatch) {
      setItems([]);
      setNextCursor(null);
      setLoading(false);
      setFailed(false);
      return true;
    }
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
    let current = true;
    queueMicrotask(() => {
      if (!current) return;
      const last = fetchBatch && lastBatch?.();
      if (last) {
        setItems(last.items);
        setNextCursor(last.nextCursor);
      }
      void load();
    });
    return () => {
      current = false;
      requestId.current += 1;
    };
  }, [fetchBatch, lastBatch, load]);

  return {
    items,
    setItems,
    loading,
    failed,
    hasMore: nextCursor !== null,
    loadMore: () => load(nextCursor ?? undefined),
    /* Someone asked for the newest rows, so none that are seconds old. */
    reload: () => {
      forgetStoreData();
      return load();
    },
  };
}
