"use client";

import {useMemo, type ReactNode} from "react";
import {House, Info} from "lucide-react";
import {StreetMap} from "@/components/customer/ui/StreetMap";
import {useAuth} from "@/context/AuthContext";
import {useCustomerAddress} from "@/context/CustomerAddressContext";
import {formatDistance} from "@/services/delivery/distance";
import {getOrderStatus} from "@/services/store/storeSchedule";
import type {FulfillmentType} from "@/types/fulfillment";
import type {CustomerStore} from "@/types/view-models/customerStore";
import {cityName} from "@/utils/cityName";
import {getStoreMapsUrl} from "@/utils/storeLinks";

interface OrderWayCardProps {
  store: CustomerStore;
  way: FulfillmentType;
  tooFar: boolean;
  /* Delivery or pickup. Shows nothing when there is no choice. */
  choice: ReactNode;
  onFees: () => void;
}

function Fact({value, children}: {value: string; children: ReactNode}) {
  return <div className="flex-auto px-3 text-left first:pl-0 last:pr-0 sm:flex-none sm:px-4"><p className="text-[15px] font-semibold">{value}</p><div className="text-sm text-slate-600">{children}</div></div>;
}

/** What the chosen way means: how far, how long and the fee for delivery; where and when for pickup. */
export function OrderWayCard({store, way, tooFar, choice, onFees}: OrderWayCardProps) {
  const {user} = useAuth();
  const {address, change} = useCustomerAddress();
  const status = getOrderStatus(store);
  const pickup = way === "pickup";
  const known = store.distance > 0;
  const pins = useMemo(() => store.latitude && store.longitude ? [{kind: "store" as const, latitude: store.latitude, longitude: store.longitude, label: store.name.trim()}] : [], [store.latitude, store.longitude, store.name]);
  const fees = (words: string) => <button type="button" onClick={onFees} className="inline-flex items-center gap-1 whitespace-nowrap rounded underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-orange-600">{words} <Info className="h-3.5 w-3.5" aria-hidden="true" /></button>;
  const closed = !status.isOpen && <Fact value="Closed">{status.isScheduleSet ? status.message : "No orders right now"}</Fact>;

  return (
    <section aria-label={pickup ? "Pickup" : "Delivery"} className="flex h-full flex-col justify-center rounded-2xl border border-slate-200 p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="empty:hidden sm:w-60">{choice}</div>
        <div className="flex divide-x divide-slate-200">
          {pickup ? (
            <>
              <Fact value="No delivery fee">{fees("Pricing and fees")}</Fact>
              {closed || <Fact value={`${store.pickupPreparationMinutes ?? store.estimatedPrepTime} min`}>Ready for pickup</Fact>}
            </>
          ) : tooFar ? <Fact value="Too far to deliver to you">{formatDistance(store.distance)} away</Fact>
            : known ? (
              <>
                <Fact value={store.deliveryFee === 0 ? "Free" : `$${store.deliveryFee.toFixed(2)}`}>{fees("Delivery fee")}</Fact>
                <Fact value={formatDistance(store.distance)}>Away</Fact>
                {closed || <Fact value={store.estimatedDeliveryTime}>Delivery time</Fact>}
              </>
            ) : (
              <>
                <Fact value="To your door"><button type="button" onClick={change} className="rounded font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 outline-none hover:decoration-slate-900 focus-visible:ring-2 focus-visible:ring-orange-600">{user ? "Add your address" : "Sign in"}</button> to see the time and price</Fact>
                {closed}
              </>
            )}
        </div>
      </div>
      {!pickup && address && known && (
        <div className="mt-4 flex items-center gap-3 border-t border-slate-200 pt-4 text-[15px] leading-5">
          <House className="h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="min-w-0 flex-1"><span className="text-slate-600">{tooFar ? "Your address" : "Delivered to"}</span><b className="block truncate font-semibold">{address.street}</b></p>
          <button type="button" onClick={change} className="shrink-0 rounded font-semibold underline decoration-slate-300 underline-offset-4 outline-none hover:decoration-slate-900 focus-visible:ring-2 focus-visible:ring-orange-600">Change</button>
        </div>
      )}
      {pickup && (
        <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,200px)_minmax(0,1fr)]">
          <div className="text-[15px] leading-6">
            <p className="font-semibold">Pick up your order at:</p>
            <a href={getStoreMapsUrl(store)} target="_blank" rel="noreferrer" className="underline decoration-slate-300 underline-offset-4 outline-none hover:decoration-slate-900 focus-visible:ring-2 focus-visible:ring-orange-600">{store.address}</a>
            <p className="text-slate-600">{cityName(store.city)}, {store.state} {store.zip}</p>
            {known && <p className="text-slate-600">{formatDistance(store.distance)} away</p>}
            {store.pickupInstructions && <p className="mt-2 text-sm leading-5 text-slate-600">{store.pickupInstructions}</p>}
          </div>
          {pins.length > 0 && <StreetMap pins={pins} className="h-44 rounded-xl" />}
        </div>
      )}
    </section>
  );
}
