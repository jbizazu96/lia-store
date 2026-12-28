"use client";

import {useCursorPages} from "@/hooks/useCursorPages";
import {storeWorkspaceClientService} from "@/services/store/storeWorkspaceClientService";

export const STORE_PAYOUTS_PAGE_SIZE = 15;

async function fetchPayouts(cursor?: string) {
  /* One extra payout reveals whether another page exists. */
  const {payouts} = await storeWorkspaceClientService.getPayouts(STORE_PAYOUTS_PAGE_SIZE + 1, cursor);
  const items = payouts.slice(0, STORE_PAYOUTS_PAGE_SIZE);
  return {items, nextCursor: payouts.length > STORE_PAYOUTS_PAGE_SIZE ? items[items.length - 1].id : null};
}

/** Payout history, one page at a time. */
export function useStorePayouts() {
  const {items: payouts, page, hasNext, loading, failedPage, loadPage} = useCursorPages(fetchPayouts);
  return {payouts, page, hasNext, loading, failedPage, loadPage};
}
