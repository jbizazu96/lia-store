import type {AdminOrderListItem} from "@/types/adminWorkspace";
import {adminOrderStatus} from "@/utils/adminOrders";
import {orderWords} from "@/utils/orderWords";

const COLORS: Record<string, string> = {completed: "bg-green-100 text-green-800", cancelled: "bg-red-100 text-red-800"};

/** The status of an order in one or two words, orange while it is under way. Without `fulfillment` a done order is only "Finished". */
export function OrderStatusPill({status, fulfillment}: {status: string; fulfillment?: AdminOrderListItem["fulfillmentType"]}) {
  const key = adminOrderStatus(status);
  return <span className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${COLORS[key] ?? "bg-orange-100 text-orange-800"}`}>{key === "completed" && !fulfillment ? "Finished" : orderWords(key, fulfillment ?? "delivery").label}</span>;
}
