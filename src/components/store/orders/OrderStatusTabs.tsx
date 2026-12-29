import {FilterTabs} from "@/components/workspace/FilterTabs";
import {ORDER_STATUS_CONFIG} from "@/config/orderStatus";

export interface OrderStatusCounts {
  total: number;
  pending: number;
  accepted: number;
  preparing: number;
  readyForPickup: number;
  outForDelivery: number;
  completed: number;
  cancelled: number;
}

interface OrderStatusTabsProps {
  /** Leave out when the totals are unknown; each status then shows its icon. */
  counts?: OrderStatusCounts;
  value: string;
  onChange: (value: string) => void;
}

/** Filters the list below by status, with store-wide counts when given. */
export function OrderStatusTabs({counts, value, onChange}: OrderStatusTabsProps) {
  const tabs = [
    {value: "all", label: "All", count: counts?.total},
    {value: "pending", label: ORDER_STATUS_CONFIG.pending.label, count: counts?.pending, icon: ORDER_STATUS_CONFIG.pending.icon, color: ORDER_STATUS_CONFIG.pending.color},
    {value: "accepted", label: ORDER_STATUS_CONFIG.accepted.label, count: counts?.accepted, icon: ORDER_STATUS_CONFIG.accepted.icon, color: ORDER_STATUS_CONFIG.accepted.color},
    {value: "preparing", label: ORDER_STATUS_CONFIG.preparing.label, count: counts?.preparing, icon: ORDER_STATUS_CONFIG.preparing.icon, color: ORDER_STATUS_CONFIG.preparing.color},
    {value: "ready_for_pickup", label: "Ready", count: counts?.readyForPickup, icon: ORDER_STATUS_CONFIG.ready_for_pickup.icon, color: ORDER_STATUS_CONFIG.ready_for_pickup.color},
    {value: "out_for_delivery", label: "Delivering", count: counts?.outForDelivery, icon: ORDER_STATUS_CONFIG.out_for_delivery.icon, color: ORDER_STATUS_CONFIG.out_for_delivery.color},
    {value: "completed", label: ORDER_STATUS_CONFIG.completed.label, count: counts?.completed, icon: ORDER_STATUS_CONFIG.completed.icon, color: ORDER_STATUS_CONFIG.completed.color},
    {value: "cancelled", label: ORDER_STATUS_CONFIG.cancelled.label, count: counts?.cancelled, icon: ORDER_STATUS_CONFIG.cancelled.icon, color: ORDER_STATUS_CONFIG.cancelled.color},
  ];

  return <FilterTabs label="Filter orders by status" tabs={tabs} value={value} onChange={onChange} />;
}
