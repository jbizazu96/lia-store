"use client";

import {useState} from "react";
import Image from "next/image";
import Link from "next/link";
import {Heart} from "lucide-react";
import {SaleBadge} from "@/components/customer/ui/ProductTile";
import {deliversHere} from "@/hooks/useHomeStores";
import {formatDistance} from "@/services/delivery/distance";
import {getOrderStatus} from "@/services/store/storeSchedule";
import type {CustomerStore} from "@/types/view-models/customerStore";
import {cityName} from "@/utils/cityName";

export interface StoreCardInfo {
  store: CustomerStore;
  /* "ready", still being worked out, or no address to work it out for. */
  delivery: "ready" | "loading" | "no-address";
  mayPickUp: boolean;
  /* Someone who picks the order up needs no delivery time or price. */
  pickup: boolean;
}

const initial = (store: CustomerStore) => store.name.trim().charAt(0).toUpperCase();
export const rated = ({reviewCount = 0, rating}: Partial<Pick<CustomerStore, "reviewCount" | "rating">>) => reviewCount > 0 && `${(rating ?? 0).toFixed(1)}★ (${reviewCount})`;
const facts = (parts: (string | false)[]) => parts.filter(Boolean).join(" • ");

function deliveryLine({store, delivery, mayPickUp, pickup}: StoreCardInfo): string {
  if (pickup) return "Pickup, no delivery fee";
  if (delivery === "no-address") return mayPickUp ? "Delivery or pickup" : "";
  if (!deliversHere(store)) return mayPickUp ? "Pickup only" : "Too far to deliver to you";
  const fee = store.deliveryFee === 0 ? "Free delivery" : `${store.deliveryFeeDisplay} delivery`;
  return mayPickUp ? `${fee} • Pickup available` : fee;
}

/** The same in one line, for a store without a card. */
export function storeLine(info: StoreCardInfo): string {
  const {store, delivery, pickup} = info;
  if (delivery === "loading") return "";
  const status = getOrderStatus(store);
  const known = delivery === "ready";
  return facts([
    !status.isOpen && (status.isScheduleSet ? status.message : "Closed"),
    known ? formatDistance(store.distance) : cityName(store.city),
    /* A closed store brings nothing in 25 minutes. */
    known && !pickup && status.isOpen && deliversHere(store) && store.estimatedDeliveryTime,
    deliveryLine(info),
  ]);
}

interface SaveStoreProps {
  store: Pick<CustomerStore, "id" | "name">;
  saved: boolean;
  onSave: (storeId: string, saved: boolean) => Promise<void>;
  className?: string;
}

/** The heart that keeps a store under "Saved stores". */
export function SaveStore({store, saved, onSave, className = ""}: SaveStoreProps) {
  const [saving, setSaving] = useState(false);
  const save = () => {
    setSaving(true);
    void onSave(store.id, !saved)
      .catch((error) => console.error("Unable to update saved store:", error))
      .finally(() => setSaving(false));
  };
  return (
    <button type="button" disabled={saving} onClick={save} aria-pressed={saved} aria-label={`Save ${store.name.trim()}`} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-700 outline-none transition hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-orange-600 disabled:opacity-50 ${className}`}>
      <Heart className={`h-[22px] w-[22px] ${saved ? "fill-orange-700 text-orange-700" : ""}`} aria-hidden="true" />
    </button>
  );
}

interface StoreCardProps extends StoreCardInfo {
  saved: boolean;
  onSave: (storeId: string, saved: boolean) => Promise<void>;
  /* What the store takes off today. */
  offer?: string;
  first?: boolean;
  /* Its width in a row; a grid gives its own. */
  className?: string;
}

/** A store with its large picture, and what someone needs to choose it. */
export function StoreCard({saved, onSave, offer, first = false, className = "", ...info}: StoreCardProps) {
  const {store, delivery, pickup} = info;
  const status = getOrderStatus(store);
  const banner = store.bannerImageVariants?.large || store.bannerUrl;
  const picture = banner || store.logoImageVariants?.medium || store.logoUrl;

  return (
    <article className={`relative ${className}`}>
      <Link href={`/store/${store.id}`} className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-4">
        <div className="relative aspect-[5/3] overflow-hidden rounded-2xl bg-stone-100">
          {picture
            ? <Image src={picture} alt="" fill preload={first} sizes="(max-width: 640px) 100vw, (max-width: 1280px) 45vw, 400px" className={`transition duration-500 group-hover:scale-[1.03] ${banner ? "object-cover" : "object-contain p-6 mix-blend-multiply"}`} />
            : <span className="absolute inset-0 flex items-center justify-center text-5xl font-bold text-slate-300">{status.isOpen && initial(store)}</span>}
          {!status.isOpen && <span className="absolute inset-0 flex items-center justify-center bg-slate-950/55 px-4 text-center text-lg font-bold text-white">{status.isScheduleSet ? status.message : "Closed"}</span>}
        </div>
        <h3 className="mt-2.5 truncate pr-10 text-[17px] font-bold tracking-tight text-slate-900">{store.name.trim()}</h3>
        {delivery === "loading"
          ? <span role="status" aria-label="Working out the delivery time and price" className="mt-1.5 block h-4 w-40 animate-pulse rounded bg-stone-100" />
          : <p className="truncate text-sm text-slate-600">{facts([rated(store), delivery === "ready" ? formatDistance(store.distance) : cityName(store.city), delivery === "ready" && !pickup && deliversHere(store) && store.estimatedDeliveryTime])}</p>}
        {delivery !== "loading" && <p className="truncate text-sm text-slate-600">{deliveryLine(info)}</p>}
        {offer && <p className="mt-1"><SaleBadge>{offer}</SaleBadge></p>}
      </Link>
      {/* Beside the name, just below the picture. */}
      <div className="pointer-events-none absolute inset-x-0 top-0">
        <div className="aspect-[5/3]" />
        <SaveStore store={store} saved={saved} onSave={onSave} className="pointer-events-auto float-right -mr-1.5 mt-1" />
      </div>
    </article>
  );
}
