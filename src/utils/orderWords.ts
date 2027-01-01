import type {AdminOrderListItem} from "@/types/adminWorkspace";
import type {OrderStatusKey} from "@/utils/adminOrders";

type Fulfillment = AdminOrderListItem["fulfillmentType"];

/** Where an order is, said the way a person would. */
export function orderWords(status: OrderStatusKey, fulfillment: Fulfillment): {label: string; sentence: string} {
  const pickup = fulfillment === "pickup";
  switch (status) {
    case "pending": return {label: "New", sentence: "Waiting for the store to accept"};
    case "accepted": return {label: "Accepted", sentence: "The store accepted the order"};
    case "preparing": return {label: "Preparing", sentence: "The store is preparing the order"};
    case "ready_for_pickup": return {label: "Ready", sentence: pickup ? "Waiting for the customer to collect it" : "Waiting for the driver to pick it up"};
    case "out_for_delivery": return {label: "On the way", sentence: "The driver is bringing the order"};
    case "completed": return pickup ? {label: "Collected", sentence: "The customer collected the order"} : {label: "Delivered", sentence: "The order was delivered"};
    case "cancelled": return {label: "Cancelled", sentence: "This order was cancelled"};
  }
}

const STOPS: OrderStatusKey[] = ["pending", "accepted", "preparing", "ready_for_pickup", "out_for_delivery", "completed"];

/** The stops of an order. No driver brings an order the customer collects. */
export const orderStops = (fulfillment: Fulfillment): OrderStatusKey[] =>
  STOPS.filter((status) => fulfillment === "delivery" || status !== "out_for_delivery");
