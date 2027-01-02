"use client";

import {use, useCallback} from "react";
import Link from "next/link";
import {ArrowLeft, ChevronRight, PackageOpen, RotateCcw, Share2} from "lucide-react";
import {DeliveryProof} from "@/components/customer/orders/DeliveryProof";
import {Problem} from "@/components/customer/orders/HelpDialog";
import {OrderHelp} from "@/components/customer/orders/OrderHelp";
import {OrderItems, OrderTotal} from "@/components/customer/orders/OrderItems";
import {OrderPlace} from "@/components/customer/orders/OrderPlace";
import {OrderRoad} from "@/components/customer/orders/OrderRoad";
import {PickupCode} from "@/components/customer/orders/PickupCode";
import {StoreRating} from "@/components/customer/orders/StoreRating";
import {mainButton} from "@/components/customer/ui/Dialog";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useCustomerOrder} from "@/hooks/useCustomerOrder";
import {useDeliveryChecks} from "@/hooks/useDeliveryChecks";
import {useOrderAgain} from "@/hooks/useOrderAgain";
import type {Order} from "@/types/order";
import {shareContent} from "@/utils/shareContent";

const page = "mx-auto max-w-[1160px] px-4 pb-10 pt-3 md:px-8 md:pb-16 md:pt-5";

function OrderDetails({order}: {order: Order}) {
  const {showSuccess} = useSuccessToast();
  const again = useOrderAgain(order.id);
  const pickup = order.fulfillmentType === "pickup";
  const completed = order.status === "completed";
  const storeName = order.store.name.trim() || "the store";

  /* The page follows the order live, so asking is enough: news shows by itself. */
  useDeliveryChecks({id: order.id, status: order.status, fulfillmentType: order.fulfillmentType, deliveryStatus: null}, useCallback(async () => undefined, []));

  const share = async () => {
    try {
      const shared = await shareContent({title: `LIA order ${order.orderNumber}`, text: `Open LIA order ${order.orderNumber}. Sign-in is required to view order details.`, url: `${window.location.origin}/orders/${order.id}`});
      if (!shared) showSuccess("Order link copied.");
    } catch {
      /* Closing the share window is fine. */
    }
  };

  return (
    <div className={page}>
      <div className="mb-3 flex items-center justify-between gap-4">
        <Link href="/orders" className="-ml-2 flex h-11 items-center gap-2 rounded-full px-2 text-[15px] font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-orange-600"><ArrowLeft className="h-5 w-5" aria-hidden="true" />Your orders</Link>
        <button type="button" onClick={() => void share()} className="-mr-2 flex h-11 items-center gap-2 rounded-full px-3 text-[15px] font-semibold outline-none transition hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-orange-600"><Share2 className="h-[18px] w-[18px]" aria-hidden="true" />Share</button>
      </div>
      <OrderRoad order={order} action={completed && <button type="button" disabled={again.working} onClick={() => void again.start()} className={`${mainButton} shrink-0 gap-2`}><RotateCcw className="h-[18px] w-[18px]" aria-hidden="true" />{again.working ? "Filling your cart…" : "Order again"}</button>} />
      {again.problem && <Problem>{again.problem}</Problem>}

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          {pickup && order.status === "ready_for_pickup" && <PickupCode orderId={order.id} />}
          {completed && <StoreRating orderId={order.id} storeName={storeName} />}
          <OrderPlace order={order} />
          {completed && !pickup && <DeliveryProof orderId={order.id} />}
          <OrderItems order={order} />
        </div>
        <aside aria-label="Payment and help" className="min-w-0 space-y-5 lg:sticky lg:top-24">
          <OrderTotal order={order} />
          <OrderHelp order={order} />
          <Link href={`/store/${order.store.id}`} className="group flex items-center gap-3 rounded-2xl bg-stone-100 px-5 py-4 text-[15px] font-semibold outline-none transition hover:bg-stone-200/70 focus-visible:ring-2 focus-visible:ring-orange-600 sm:px-6"><span className="min-w-0 flex-1 break-words">More from {storeName}</span><ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" /></Link>
        </aside>
      </div>
    </div>
  );
}

export default function OrderPage({params}: {params: Promise<{orderId: string}>}) {
  const {orderId} = use(params);
  const {order, loading} = useCustomerOrder({orderId});
  if (order) return <OrderDetails key={order.id} order={order} />;
  if (loading) {
    return (
      <div role="status" aria-label="Loading your order" className={page}>
        <div className="mt-14 h-64 animate-pulse rounded-3xl bg-stone-100 motion-reduce:animate-none" />
        <div className="mt-5 h-80 animate-pulse rounded-2xl bg-stone-100 motion-reduce:animate-none" />
      </div>
    );
  }
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-stone-100"><PackageOpen className="h-7 w-7" aria-hidden="true" /></span>
      <h1 className="mt-5 text-2xl font-bold tracking-tight">We couldn&apos;t find this order</h1>
      <p className="mt-2 max-w-sm text-[15px] leading-6 text-slate-600">Check your internet, or open it from your orders.</p>
      <Link href="/orders" className={`${mainButton} mt-6`}>See your orders</Link>
    </div>
  );
}
