import type {Order} from "@shared/types/order";
import {useEffect, useState} from "react";
import {useAuth} from "@/context/AuthContext";
import {listenToOrder} from "@/services/orders";

/* One order, live. Undefined while loading, null when it can't be shown. */
export function useOrderDetails(orderId: string): Order | null | undefined {
  const {status, user} = useAuth();
  const uid = status === "ready" ? user?.uid : undefined;
  const key = uid ? `${uid} ${orderId}` : "";
  const [loaded, setLoaded] = useState<{key: string; order: Order | null}>();
  useEffect(() => {
    if (!key) return;
    return listenToOrder(
      orderId,
      (order) => setLoaded({key, order}),
      (error) => {
        console.warn("Unable to load the order", error);
        setLoaded({key, order: null});
      },
    );
  }, [key, orderId]);
  return loaded?.key === key ? loaded.order : undefined;
}
