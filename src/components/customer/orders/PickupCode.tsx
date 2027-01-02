"use client";

import {linkButton} from "@/components/checkout/CheckoutBox";
import {useLoad} from "@/hooks/useLoad";
import {getCustomerPickupCode} from "@/services/order/customerPickupService";

/** The code that shows the store whose order it is. */
export function PickupCode({orderId}: {orderId: string}) {
  const {data, failed, reload} = useLoad(`pickup-code-${orderId}`, () => getCustomerPickupCode(orderId));
  return (
    <section aria-labelledby="pickup-code" className="rounded-2xl border border-slate-200 p-5 text-center sm:p-6">
      <h2 id="pickup-code" className="text-lg font-bold tracking-tight sm:text-xl">Your pickup code</h2>
      <p aria-label={data?.split("").join(" ")} className="mt-3 rounded-2xl bg-orange-50 py-4 pl-[0.25em] text-[40px] font-bold leading-[48px] tracking-[0.25em] text-orange-800">{data ?? "••••••"}</p>
      <p className="mt-3 text-[15px] leading-6 text-slate-600">Show this code to the store when you have your order.</p>
      {failed && <p role="alert" className="mt-2 text-[15px]">Your code didn&apos;t load. <button type="button" onClick={() => void reload()} className={linkButton}>Try again</button></p>}
    </section>
  );
}
