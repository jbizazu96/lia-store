"use client";

import {useState, type ReactNode} from "react";
import {ArrowUpRight, ChevronDown, Clock, Globe, MapPin, Phone, type LucideIcon} from "lucide-react";
import {Dialog} from "@/components/customer/ui/Dialog";
import {StreetMap} from "@/components/customer/ui/StreetMap";
import {formatStoreTime, getOrderStatus, getStoreStatus, orderSchedule} from "@/services/store/storeSchedule";
import type {CustomerStore} from "@/types/view-models/customerStore";
import {cityName} from "@/utils/cityName";
import {formatPhoneNumber} from "@/utils/phone";
import {getStoreMapsUrl, getStorePhoneUrl} from "@/utils/storeLinks";
import {websiteName} from "@/utils/website";

const row = "flex w-full items-center gap-4 rounded-xl py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-orange-600";

function LinkRow({icon: Icon, href, away = false, children}: {icon: LucideIcon; href: string; away?: boolean; children: ReactNode}) {
  return (
    <li>
      <a href={href} {...(away ? {target: "_blank", rel: "noreferrer"} : {})} className={`${row} hover:bg-stone-50`}>
        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 break-words text-[15px] leading-5">{children}</span>
        <ArrowUpRight className="h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
      </a>
    </li>
  );
}

/** LIA takes orders a little shorter than the store is open, so there are two weeks to look at. */
function Hours({store}: {store: CustomerStore}) {
  const [whose, setWhose] = useState<"lia" | "store">("lia");
  const week = whose === "lia" ? orderSchedule(store.schedule, store.orderHours) : store.schedule ?? [];
  const today = new Intl.DateTimeFormat("en-US", {weekday: "long", timeZone: store.fulfillmentTimezone || "America/Chicago"}).format();
  return (
    <div className="pb-4 sm:pl-9">
      <div role="group" aria-label="Whose hours" className="grid grid-cols-2 rounded-full bg-stone-200/70 p-1">
        {([["lia", "LIA"], ["store", "Store"]] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={whose === id} onClick={() => setWhose(id)} className={`h-9 rounded-full text-sm font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-orange-600 ${whose === id ? "bg-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>{label}</button>
        ))}
      </div>
      <p className="mt-3 text-sm text-slate-600">{whose === "lia" ? "When you can order on LIA" : "When the store itself is open"}</p>
      <dl className="mt-2">
        {week.map(({day, open, close, isClosed}) => (
          <div key={day} className={`flex justify-between gap-4 py-1.5 text-[15px] ${day === today ? "font-semibold" : ""}`}>
            <dt>{day}{day === today && " (today)"}</dt>
            <dd className={day === today ? "" : "text-slate-600"}>{isClosed || !open || !close ? "Closed" : `${formatStoreTime(open)} – ${formatStoreTime(close)}`}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Where the store is, when it is open, and how to reach it. */
export function StoreInfoDialog({store, onClose}: {store: CustomerStore; onClose: () => void}) {
  const [showsHours, setShowsHours] = useState(false);
  const status = getOrderStatus(store);
  const shopOpen = getStoreStatus(store.schedule, store.isOpen, store.fulfillmentTimezone).isOpen;
  const [pins] = useState(() => store.latitude && store.longitude ? [{kind: "store" as const, latitude: store.latitude, longitude: store.longitude, label: store.name.trim()}] : []);
  return (
    <Dialog title={store.name.trim()} onClose={onClose} top={pins.length ? <StreetMap pins={pins} className="h-52 sm:h-60" /> : undefined}>
      <ul className="mt-2 divide-y divide-slate-200/70">
        <LinkRow icon={MapPin} href={getStoreMapsUrl(store)} away><b className="block font-semibold">{store.address}</b><span className="text-slate-600">{cityName(store.city)}, {store.state} {store.zip}</span></LinkRow>
        <li>
          <button type="button" aria-expanded={showsHours} disabled={!status.isScheduleSet} onClick={() => setShowsHours((shows) => !shows)} className={`${row} enabled:hover:bg-stone-50`}>
            <Clock className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 text-[15px] leading-5">
              <b className={`block font-semibold ${status.isOpen ? "text-emerald-700" : "text-red-700"}`}>{status.isOpen ? "Open" : shopOpen ? "Not taking LIA orders" : "Closed"}</b>
              {status.isScheduleSet && <span className="text-slate-600">{status.isOpen ? `Takes LIA orders until ${status.closingTime}` : status.message}</span>}
            </span>
            {status.isScheduleSet && <ChevronDown className={`h-5 w-5 shrink-0 text-slate-500 transition ${showsHours ? "rotate-180" : ""}`} aria-hidden="true" />}
          </button>
          {showsHours && <Hours store={store} />}
        </li>
        {store.websiteUrl && <LinkRow icon={Globe} href={store.websiteUrl} away>{websiteName(store.websiteUrl)}</LinkRow>}
        {store.phone && <LinkRow icon={Phone} href={getStorePhoneUrl(store.phone)}>{formatPhoneNumber(store.phone)}</LinkRow>}
      </ul>
      {store.description?.trim() && (
        <section className="mt-4">
          <h3 className="text-lg font-bold tracking-tight">From the {store.storeKind === "restaurant" ? "restaurant" : "store"}</h3>
          <p className="mt-1.5 whitespace-pre-line break-words text-[15px] leading-6 text-slate-700">{store.description.trim()}</p>
        </section>
      )}
    </Dialog>
  );
}
