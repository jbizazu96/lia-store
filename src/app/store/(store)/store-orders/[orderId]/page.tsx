"use client";

/*
  Store Order Detail Page
  Location: /store/store-orders/[orderId]

  The store can move an order from pending to ready_for_pickup.
  LIA handles out_for_delivery and completed for deliveries.
*/

import {use, useEffect, useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {AlertCircle} from "lucide-react";
import {OrderDetailSkeleton} from "@/components/store/orders/OrderDetailSkeleton";
import {StoreOrderDetailView} from "@/components/store/orders/StoreOrderDetailView";
import {useStoreWorkspace} from "@/context/StoreWorkspaceContext";
import {useDeliveryChecks} from "@/hooks/useDeliveryChecks";
import {useStoreOrder} from "@/hooks/useStoreOrder";
import {useStoreWording} from "@/hooks/useStoreWording";
import {orderService} from "@/services/order/orderService";
import type {Order} from "@/types/order";

interface OrderDetailsPageProps {
  params: Promise<{
    orderId: string;
  }>;
}

export default function OrderDetailsPage({params}: OrderDetailsPageProps) {
  const {orderId} = use(params);
  const router = useRouter();
  const wording = useStoreWording();
  const {entry} = useStoreWorkspace();
  const staffUser = entry?.access.role === "staff";
  const readOnly = staffUser && entry.access.permissions.orders === "read";
  const {order, loading, error, isAuthenticated, refreshOrder} = useStoreOrder({orderId});
  useDeliveryChecks(order && {...order, deliveryStatus: order.shipday?.status ?? null}, refreshOrder);
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState("");
  const signedOut = !loading && !isAuthenticated;

  useEffect(() => {
    if (signedOut) router.push("/login");
  }, [router, signedOut]);

  const handleStatusUpdate = async (newStatus: Order["status"], reason?: string) => {
    if (!order) return;
    try {
      setUpdating(true);
      setActionError("");
      await orderService.updateStatus(order.id, newStatus, reason);
      await refreshOrder();
    } catch (updateError) {
      console.error("Error updating order:", updateError);
      setActionError(updateError instanceof Error ? updateError.message : "Failed to update order status.");
    } finally {
      setUpdating(false);
    }
  };

  /* Errors are shown beside the pickup code field. */
  const handleCompletePickup = async (code: string) => {
    if (!order) return;
    setUpdating(true);
    try {
      await orderService.completePickup(order.id, code);
      await refreshOrder();
    } finally {
      setUpdating(false);
    }
  };

  if (signedOut) return null;
  if (loading) return <OrderDetailSkeleton />;

  if (error || !order) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
        <AlertCircle aria-hidden="true" className="mx-auto h-12 w-12 text-slate-300" />
        <p className="mt-4 text-slate-600">{error || "Order not found"}</p>
        <Link
          href="/store/store-orders"
          className="mt-5 inline-block rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white outline-none transition-colors hover:bg-orange-700 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
        >
          Back to orders
        </Link>
      </div>
    );
  }

  return (
    <StoreOrderDetailView
      order={order}
      wording={wording}
      hideFinancials={staffUser}
      canManage={!readOnly}
      updating={updating}
      actionError={actionError}
      onStatusUpdate={handleStatusUpdate}
      onCompletePickup={handleCompletePickup}
    />
  );
}
