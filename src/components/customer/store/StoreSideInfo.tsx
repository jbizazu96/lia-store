import {Clock} from "lucide-react";
import {formatDistance} from "@/services/delivery/distance";
import {getOrderStatus} from "@/services/store/storeSchedule";
import type {CustomerStore} from "@/types/view-models/customerStore";
import {storeTypeLabel} from "../../../../shared/config/storeKinds";

/** What a restaurant is, beside its delivery and pickup card on a wide screen. */
export function StoreSideInfo({store, onMore}: {store: CustomerStore; onMore: () => void}) {
  const status = getOrderStatus(store);
  const facts = [
    store.reviewCount > 0 && `${(store.rating ?? 0).toFixed(1)}★ (${store.reviewCount})`,
    store.distance > 0 && formatDistance(store.distance),
  ].filter(Boolean).join(" • ");
  return (
    <section aria-label="Store info" className="mb-5 hidden border-b border-slate-200 pb-5 text-[15px] leading-6 text-slate-700 xl:block">
      <h2 className="mb-2 text-lg font-bold tracking-tight text-slate-900">Store info</h2>
      <p className={`flex items-center gap-2 font-semibold ${status.isOpen ? "text-emerald-700" : "text-red-700"}`}><Clock className="h-[18px] w-[18px] shrink-0 text-slate-600" aria-hidden="true" />{status.statusText}</p>
      {status.isScheduleSet && <p>{status.isOpen ? `Orders until ${status.closingTime}` : status.message}</p>}
      {facts && <p>{facts}</p>}
      <p>{storeTypeLabel(store)}</p>
      <button type="button" onClick={onMore} className="mt-3 h-10 w-full rounded-full border border-slate-300 text-sm font-semibold text-slate-900 outline-none transition hover:bg-stone-50 focus-visible:ring-2 focus-visible:ring-orange-600">See more</button>
    </section>
  );
}
