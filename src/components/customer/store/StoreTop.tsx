"use client";

import {useState, type ReactNode} from "react";
import Image from "next/image";
import {AnimatePresence} from "framer-motion";
import {Heart} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import {useCustomerAddress} from "@/context/CustomerAddressContext";
import {useCustomerFavoriteStores} from "@/hooks/useCustomerFavoriteStores";
import {useApplicableMarketplacePricing} from "@/hooks/useMarketplacePricingPolicy";
import {formatDistance} from "@/services/delivery/distance";
import {getOrderStatus} from "@/services/store/storeSchedule";
import type {CustomerStore} from "@/types/view-models/customerStore";
import {StoreInfoDialog} from "./StoreInfoDialog";
import {PricingFeesModal} from "./PricingFeesModal";

const quiet = "font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 outline-none hover:decoration-slate-900 focus-visible:ring-2 focus-visible:ring-orange-600";

interface StoreTopProps {
  store: CustomerStore;
  tooFar: boolean;
  showsInfo: boolean;
  onInfo: (shows: boolean) => void;
  /* Beside the name, for a restaurant. Its OrderWayCard then says the distance, time and fee, and on a wide screen StoreSideInfo the rest. */
  search?: ReactNode;
  showsFees: boolean;
  onFees: (shows: boolean) => void;
}

/** The store's banner, its name, and what delivery takes and costs. */
export function StoreTop({store, tooFar, showsInfo, onInfo, search, showsFees, onFees}: StoreTopProps) {
  const {isFavorite, setFavorite} = useCustomerFavoriteStores();
  const {user} = useAuth();
  const {change} = useCustomerAddress();
  const [saving, setSaving] = useState(false);
  const policy = useApplicableMarketplacePricing(store.id)?.policy ?? null;
  const name = store.name.trim();
  const saved = isFavorite(store.id);
  const status = getOrderStatus(store);
  const banner = store.bannerImageVariants?.large || store.bannerUrl;
  const logo = store.logoImageVariants?.medium || store.logoUrl;
  const known = store.distance > 0;
  const facts = [
    store.reviewCount > 0 && `${(store.rating ?? 0).toFixed(1)}★ (${store.reviewCount})`,
    !search && known && formatDistance(store.distance),
    !search && known && !tooFar && store.estimatedDeliveryTime,
    !search && known && !tooFar && (store.deliveryFee === 0 ? "Free delivery" : `$${store.deliveryFee.toFixed(2)} delivery`),
  ].filter(Boolean).join(" • ");

  const save = () => {
    setSaving(true);
    void setFavorite(store.id, !saved)
      .catch((error) => console.error("Unable to update saved store:", error))
      .finally(() => setSaving(false));
  };

  return (
    <header>
      <div className="relative -mx-4 h-36 bg-stone-100 md:mx-0 md:h-52 md:rounded-3xl lg:h-64">
        {banner && <Image src={banner} alt="" fill preload sizes="(max-width: 768px) 100vw, 1300px" className="object-cover md:rounded-3xl" />}
        <span className="absolute -bottom-7 left-4 flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-full bg-white text-3xl font-bold text-slate-400 shadow-md ring-4 ring-white md:left-6 md:h-[88px] md:w-[88px]">
          {logo ? <Image src={logo} alt="" fill sizes="88px" className="object-cover" /> : name.charAt(0).toUpperCase()}
        </span>
        <button type="button" onClick={save} disabled={saving} aria-pressed={saved} aria-label={`Save ${name}`} className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-900 shadow-md outline-none transition hover:scale-105 focus-visible:ring-2 focus-visible:ring-orange-600 disabled:opacity-60">
          <Heart className={`h-[22px] w-[22px] ${saved ? "fill-orange-700 text-orange-700" : ""}`} aria-hidden="true" />
        </button>
      </div>
      <div className="mt-10 flex flex-col gap-4 md:mt-9 md:pl-2 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-balance text-[26px] font-bold leading-8 tracking-tight text-slate-900 md:text-[34px] md:leading-10">{name}</h1>
          <p className={`text-[15px] text-slate-600 ${search ? "xl:hidden" : ""}`}>
            <span className={`font-semibold ${status.isOpen ? "text-emerald-700" : "text-red-700"}`}>{status.statusText}</span>
            {status.isScheduleSet && ` • ${status.isOpen ? `Orders until ${status.closingTime}` : status.message}`}{facts && ` • ${facts}`}
          </p>
          {!search && !known && <p className="text-[15px] text-slate-600"><button type="button" onClick={change} className={quiet}>{user ? "Add your address" : "Sign in"}</button> to see the delivery time and price.</p>}
          {!search && tooFar && <p className="text-[15px] font-medium text-amber-900">This store can&apos;t deliver to your address.</p>}
          <p className={`flex gap-5 pt-0.5 text-sm ${search ? "xl:hidden" : ""}`}>
            <button type="button" onClick={() => onInfo(true)} className={quiet}>Hours and address</button>
            <button type="button" onClick={() => onFees(true)} className={quiet}>Pricing and fees</button>
          </p>
        </div>
        {search && <div className="w-full shrink-0 lg:w-[340px]">{search}</div>}
      </div>
      <PricingFeesModal open={showsFees} onClose={() => onFees(false)} deliveryFee={store.deliveryFee} known={known && !tooFar} policy={policy} />
      <AnimatePresence>{showsInfo && <StoreInfoDialog store={store} onClose={() => onInfo(false)} />}</AnimatePresence>
    </header>
  );
}
