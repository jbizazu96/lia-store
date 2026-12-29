import {DELIVERY_CHECK_MS, needsDeliveryChecks} from "@shared/order/deliveryChecks";
import type {Order} from "@shared/types/order";
import {useFocusEffect} from "expo-router";
import {useCallback} from "react";
import {AppState} from "react-native";
import {checkDelivery} from "@/services/orders";

/*
 * While a delivery is under way and this page is on screen, asks the server
 * for news every 30 seconds. The page follows the order live, so it updates
 * by itself when there is some.
 */
export function useDeliveryChecks(order: Order | null | undefined): void {
  const orderId = needsDeliveryChecks(order) ? order?.id : undefined;
  useFocusEffect(useCallback(() => {
    if (!orderId) return;
    const check = () => {
      if (AppState.currentState !== "active") return;
      checkDelivery(orderId).catch((error) => console.warn("Unable to check the delivery", error));
    };
    check();
    const timer = setInterval(check, DELIVERY_CHECK_MS);
    /* Right away when the customer comes back to the app. */
    const subscription = AppState.addEventListener("change", check);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [orderId]));
}
