"use client";

import Image from "next/image";
import {useLoad} from "@/hooks/useLoad";
import {customerDeliveryProofClientService} from "@/services/order/customerDeliveryProofClientService";

/** The driver's photos and the signature. Nothing when there are none, or when they don't load. */
export function DeliveryProof({orderId}: {orderId: string}) {
  const {data} = useLoad(`proof-${orderId}`, () => customerDeliveryProofClientService.get(orderId));
  const pictures = data ? [
    ...data.imageUrls.map((url, index) => ({url, name: data.imageUrls.length > 1 ? `Delivery photo ${index + 1}` : "Delivery photo", drawn: false})),
    ...(data.signatureUrl ? [{url: data.signatureUrl, name: "Signature", drawn: true}] : []),
  ] : [];
  if (pictures.length === 0) return null;
  return (
    <section aria-labelledby="delivery-proof" className="rounded-2xl border border-slate-200 p-5 sm:p-6">
      <h2 id="delivery-proof" className="text-lg font-bold tracking-tight sm:text-xl">From your driver</h2>
      <p className="mt-1 text-[15px] leading-6 text-slate-600">Taken when your order was delivered.</p>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {pictures.map(({url, name, drawn}) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noreferrer" className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2">
              <span className="relative block aspect-square overflow-hidden rounded-xl bg-stone-100"><Image src={url} alt="" fill sizes="(max-width: 640px) 45vw, 220px" className={drawn ? "object-contain p-3" : "object-cover transition group-hover:scale-105"} /></span>
              <span className="mt-1.5 block text-sm font-medium group-hover:underline">{name}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
