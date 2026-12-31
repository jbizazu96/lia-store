"use client";

import {useCursorPages} from "@/hooks/useCursorPages";
import {lastStorePage, storeWorkspaceClientService, type StoreWorkspacePayout} from "@/services/store/storeWorkspaceClientService";

export const STORE_PAYOUTS_PAGE_SIZE = 15;

/* One extra payout reveals whether another page exists. */
const REQUESTED = STORE_PAYOUTS_PAGE_SIZE + 1;

function payoutPage({payouts}: {payouts: StoreWorkspacePayout[]}) {
  const items = payouts.slice(0, STORE_PAYOUTS_PAGE_SIZE);
  return {items, nextCursor: payouts.length > STORE_PAYOUTS_PAGE_SIZE ? items[items.length - 1].id : null};
}

const fetchPayouts = async (cursor?: string) => payoutPage(await storeWorkspaceClientService.getPayouts(REQUESTED, cursor));

function lastPayouts() {
  const last = lastStorePage.payouts(REQUESTED);
  return last && payoutPage(last);
}

/** Payout history, one page at a time. */
export function useStorePayouts() {
  const {items: payouts, page, hasNext, loading, failedPage, loadPage} = useCursorPages(fetchPayouts, lastPayouts);
  return {payouts, page, hasNext, loading, failedPage, loadPage};
}
