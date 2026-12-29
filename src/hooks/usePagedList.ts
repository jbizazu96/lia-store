import {useState} from "react";
import {useListBatches, type ListBatch} from "@/hooks/useListBatches";
import {listPage} from "@/utils/listPage";

export const PAGE_SIZE = 15;

/**
 * A server list shown one page at a time. Next asks for the next rows, and
 * pages already seen are kept. `fetchBatch` is null until there is something to list.
 */
export function usePagedList<Item>(fetchBatch: ((cursor?: string) => Promise<ListBatch<Item>>) | null) {
  const list = useListBatches(fetchBatch);
  const [requestedPage, setPage] = useState(1);
  const current = listPage(list.items, requestedPage, PAGE_SIZE);

  /** Resolves to false when the page could not be loaded. */
  const goToPage = async (page: number): Promise<boolean> => {
    if (page * PAGE_SIZE > list.items.length && list.hasMore && !await list.loadMore()) return false;
    setPage(page);
    return true;
  };

  return {
    ...list,
    rows: current.items,
    page: current.page,
    hasNext: current.hasNext || (list.hasMore && current.items.length === PAGE_SIZE),
    /** The server stopped looking before it filled this page. */
    short: list.hasMore && !list.loading && current.items.length < PAGE_SIZE,
    goToPage,
    firstPage: () => setPage(1),
    retry: () => void (list.items.length > 0 && list.hasMore ? list.loadMore() : list.reload()),
  };
}
