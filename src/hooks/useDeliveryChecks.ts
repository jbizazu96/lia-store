"use client";

import {useEffect, useRef} from "react";
import {httpsCallable} from "@/lib/serverFunctions";
import {functions} from "@/lib/firebase";
import {DELIVERY_CHECK_MS, needsDeliveryChecks} from "../../shared/order/deliveryChecks";

interface ShownOrder {
  id: string;
  status: string;
  fulfillmentType?: string;
  deliveryStatus: string | null;
}

/*
 * While a delivery is under way and this page is visible, asks the server for
 * news every 30 seconds. Calls `reload` when the page shows an older status.
 */
export function useDeliveryChecks(order: ShownOrder | null, reload: () => Promise<void>): void {
  const latest = useRef({order, reload});
  useEffect(() => { latest.current = {order, reload}; });
  const orderId = needsDeliveryChecks(order) ? order?.id : undefined;

  useEffect(() => {
    if (!orderId) return;
    let stopped = false;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const {data} = await httpsCallable<{orderId: string}, {status: string | null; deliveryStatus: string | null}>(
          functions, "refreshDelivery",
        )({orderId});
        const shown = latest.current.order;
        if (stopped || !shown || (data.status === shown.status && data.deliveryStatus === shown.deliveryStatus)) return;
        await latest.current.reload();
      } catch (error) {
        console.warn("Unable to check the delivery", error);
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), DELIVERY_CHECK_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [orderId]);
}
