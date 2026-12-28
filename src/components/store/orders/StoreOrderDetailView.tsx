"use client";

import {AlertCircle, XCircle} from "lucide-react";
import {ScheduledFulfillmentNotice} from "@/components/orders/ScheduledFulfillmentNotice";
import type {StoreWording} from "@/config/storeWording";
import type {Order} from "@/types/order";
import {CustomerInfo} from "./CustomerInfo";
import {OrderActions} from "./OrderActions";
import {OrderDetailHeader} from "./OrderDetailHeader";
import {OrderInvestigationNotice} from "./OrderInvestigationNotice";
import {OrderItems} from "./OrderItems";
import {OrderTimeline} from "./OrderTimeline";
import {PaymentSummary} from "./PaymentSummary";

interface StoreOrderDetailViewProps {
  order: Order;
  wording: StoreWording;
  hideFinancials: boolean;
  canManage: boolean;
  updating: boolean;
  actionError: string;
  onStatusUpdate: (status: Order["status"], reason?: string) => Promise<void>;
  onCompletePickup: (code: string) => Promise<void>;
}

export function StoreOrderDetailView({
  order,
  wording,
  hideFinancials,
  canManage,
  updating,
  actionError,
  onStatusUpdate,
  onCompletePickup,
}: StoreOrderDetailViewProps) {
  const showActions = canManage && order.status !== "cancelled";
  const hasSideColumn = showActions || !hideFinancials;

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <OrderDetailHeader order={order} />

      {actionError && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> {actionError}
        </p>
      )}

      {order.status === "cancelled" ? (
        <section className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900">
          <XCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <h3 className="font-semibold">This order was cancelled</h3>
            {order.cancellationReason && <p className="mt-1 text-sm">Reason: {order.cancellationReason}</p>}
          </div>
        </section>
      ) : (
        <OrderTimeline order={order} />
      )}

      <OrderInvestigationNotice investigation={order.liaInvestigation} />
      <ScheduledFulfillmentNotice order={order} />

      {/* Phones: next action, items, customer, then earnings. */}
      <div className="grid items-start gap-5 lg:grid-cols-3">
        {hasSideColumn && (
          <div className="contents lg:col-start-3 lg:row-start-1 lg:flex lg:flex-col lg:gap-5">
            {showActions && (
              <div className="min-w-0">
                <OrderActions
                  status={order.status}
                  fulfillmentType={order.fulfillmentType}
                  business={wording.business}
                  customerPickupCode={order.pickup?.code}
                  scheduling={order.scheduling}
                  updating={updating}
                  onCompletePickup={onCompletePickup}
                  onStatusUpdate={onStatusUpdate}
                />
              </div>
            )}
            {!hideFinancials && (
              <div className="order-last min-w-0 lg:order-none">
                <PaymentSummary order={order} wording={wording} />
              </div>
            )}
          </div>
        )}
        <div className={`min-w-0 space-y-5 lg:col-start-1 lg:row-start-1 ${hasSideColumn ? "lg:col-span-2" : "lg:col-span-3"}`}>
          <OrderItems items={order.items} wording={wording} />
          <CustomerInfo order={order} business={wording.business} />
        </div>
      </div>
    </div>
  );
}
