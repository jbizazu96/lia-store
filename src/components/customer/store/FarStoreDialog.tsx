"use client";

import {useMemo} from "react";
import {useRouter} from "next/navigation";
import {ChevronRight, House} from "lucide-react";
import {Dialog, mainButton, quietButton} from "@/components/customer/ui/Dialog";
import {StreetMap, type MapPin} from "@/components/customer/ui/StreetMap";
import {useCustomerAddress} from "@/context/CustomerAddressContext";
import {formatDistance} from "@/services/delivery/distance";

interface FarStoreDialogProps {
  store: {id: string; name: string; city: string; latitude: number; longitude: number};
  /* In miles; 0 when it isn't known. */
  distance: number;
  mayPickUp: boolean;
  onPickUp: () => void;
  /* Stays in the store, to look around. */
  onClose: () => void;
}

/** Why a store can't deliver here, on a map, and what someone can do instead. */
export function FarStoreDialog({store, distance, mayPickUp, onPickUp, onClose}: FarStoreDialogProps) {
  const router = useRouter();
  const {address, edit} = useCustomerAddress();
  const pins = useMemo<MapPin[]>(() => [
    {kind: "store", latitude: store.latitude, longitude: store.longitude, label: store.name.trim()},
    ...(address ? [{kind: "home" as const, latitude: address.latitude, longitude: address.longitude, label: "You"}] : []),
  ], [address, store.latitude, store.longitude, store.name]);
  const otherStores = () => router.push("/home");

  return (
    <Dialog
      title="This store can't deliver to you"
      onClose={onClose}
      top={<StreetMap pins={pins} className="h-56 sm:h-72" />}
      buttons={mayPickUp ? (
        <>
          <button type="button" onClick={otherStores} className={quietButton}>Find stores near you</button>
          <button type="button" onClick={onPickUp} className={mainButton}>Switch to pickup</button>
        </>
      ) : (
        <>
          <button type="button" onClick={onClose} className={quietButton}>Look around</button>
          <button type="button" onClick={otherStores} className={mainButton}>Find stores near you</button>
        </>
      )}
    >
      <p className="mt-1.5 text-[15px] leading-6 text-slate-600">
        {distance > 0 ? `It is ${formatDistance(distance)} away, outside its delivery area. ` : "Your address is outside its delivery area. "}
        {mayPickUp ? "You can still order and pick it up at the store." : "You can still look at what it sells."}
      </p>
      {address && (
        <button type="button" onClick={() => { onClose(); edit(); }} className="mt-4 flex w-full items-center gap-3.5 rounded-2xl border border-slate-200 p-3.5 text-left outline-none transition hover:bg-stone-50 focus-visible:ring-2 focus-visible:ring-orange-600">
          <House className="h-5 w-5 shrink-0 text-orange-700" aria-hidden="true" />
          <span className="min-w-0 flex-1 text-[15px] leading-5"><b className="block font-semibold">Change your address</b><span className="block truncate text-slate-600">{address.street}, {address.city}</span></span>
          <ChevronRight className="h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
        </button>
      )}
      <button type="button" onClick={() => router.push(`/help?request=order-zone&storeId=${encodeURIComponent(store.id)}&storeCity=${encodeURIComponent(store.city)}`)} className="mt-4 text-sm font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 outline-none hover:decoration-slate-900 focus-visible:ring-2 focus-visible:ring-orange-600">Ask LIA to let you order from this area</button>
    </Dialog>
  );
}
