"use client";

import {useEffect, useState} from "react";
import {startCustomerPerformanceTrace} from "@/services/performance/customerPerformanceService";
import {storeService} from "@/services/store/storeService";
import {customerProfileClientService, type CustomerProfile} from "@/services/user/customerProfileClientService";
import type {Store} from "@/types/store";

interface CheckoutData {
  storeId: string;
  profile: CustomerProfile;
  /* Null when the store can't be ordered from anymore. */
  store: Store | null;
}

/** Who orders, and the store of the cart. The address comes from CustomerAddressContext. */
export function useCheckout(storeId: string) {
  const [data, setData] = useState<CheckoutData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    const trace = startCustomerPerformanceTrace("customer_checkout_data_ready");
    Promise.all([customerProfileClientService.getProfile(), storeService.getStore(storeId)])
      .then(([profile, store]) => {
        if (active) setData({storeId, profile, store});
        trace.stop({status: active ? "success" : "cancelled"});
      })
      .catch((error) => {
        console.error("Unable to load checkout:", error);
        if (active) setFailed(true);
        trace.stop({status: "error"});
      });
    return () => {
      active = false;
    };
  }, [storeId, attempt]);

  return {
    data: data?.storeId === storeId ? data : null,
    failed,
    retry: () => {
      setFailed(false);
      setAttempt((count) => count + 1);
    },
  };
}
