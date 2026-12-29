import {useCallback} from "react";
import {useListBatches} from "@/hooks/useListBatches";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";

/** Paid orders for one status and issue, newest first. */
export function useAdminOrders(status: string, exception: string) {
  const {items: orders, ...list} = useListBatches(useCallback(async (cursor?: string) => {
    const result = await adminWorkspaceClientService.getOrders({status, exception, ...(cursor ? {cursor} : {})});
    return {items: result.orders, nextCursor: result.nextCursor};
  }, [status, exception]));

  return {orders, ...list};
}
