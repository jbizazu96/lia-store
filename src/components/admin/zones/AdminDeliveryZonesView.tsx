"use client";

import {useRef, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {AlertCircle, ChevronRight, MapPin, Search, SearchX} from "lucide-react";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {LoadFailed, requestCardClass} from "@/components/admin/requests/RequestParts";
import {MatchAccountsCard} from "@/components/admin/zones/MatchAccountsCard";
import {ZONE_STATUS, ZoneStatusBadge} from "@/components/admin/zones/ZoneParts";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {DeliveryZone} from "@/types/deliveryZone";
import {searchZones, zoneHasArea} from "@/utils/deliveryZones";
import {listPage} from "@/utils/listPage";

const PAGE_SIZE = 15;
/* A card names a few cities; the zone itself has them all. */
const CITIES_SHOWN = 5;

function ZoneCard({zone, href}: {zone: DeliveryZone; href: string}) {
  const more = zone.cities.length - CITIES_SHOWN;
  return (
    <Link href={href} className={`group flex h-full flex-col p-5 transition-colors hover:border-orange-300 sm:p-6 ${requestCardClass} ${zoneHasArea(zone) ? "" : "!border-amber-300"} ${focusRing}`}>
      <span className="flex items-start gap-3">
        <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${zone.isActive ? "bg-orange-600 text-white" : "bg-slate-100 text-slate-500"}`}><MapPin className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block break-words text-lg font-semibold leading-tight text-slate-900">{zone.name}</span>
          <span className="mt-0.5 block text-sm text-slate-600">{zone.primaryStateCode}{zone.postalCodes.length > 0 && ` · ${zone.postalCodes.length} ZIP ${zone.postalCodes.length === 1 ? "code" : "codes"}`}</span>
        </span>
        <ZoneStatusBadge active={zone.isActive} />
      </span>
      {zone.cities.length > 0 && (
        <span className="mt-4 flex flex-wrap gap-1.5">
          {zone.cities.slice(0, CITIES_SHOWN).map((city) => <span key={city.key} className="max-w-full truncate rounded-full bg-slate-100 px-2.5 py-1 text-sm text-slate-700">{city.name}</span>)}
          {more > 0 && <span className="px-1 py-1 text-sm text-slate-600">and {more} more</span>}
        </span>
      )}
      {!zoneHasArea(zone) && <span className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-900"><AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> Add a city or ZIP code so addresses can match</span>}
      <span className="mt-auto flex items-center justify-between gap-3 pt-5 text-sm">
        <span className="text-slate-700">Delivers up to <span className="font-semibold text-slate-900">{zone.maximumRouteMiles} {zone.maximumRouteMiles === 1 ? "mile" : "miles"}</span></span>
        <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-300 group-hover:text-orange-600" />
      </span>
    </Link>
  );
}

export function AdminDeliveryZonesView() {
  const router = useRouter();
  const pathname = usePathname();
  const requestedStatus = useSearchParams().get("status");
  const status = requestedStatus === "on" || requestedStatus === "off" ? requestedStatus : "all";
  const writable = useAdminAccess().canWrite("delivery_zones");
  const {application: loaded, failed, reload: load} = useApplicationReview(adminWorkspaceClientService.getDeliveryZones, adminWorkspaceClientService.getDeliveryZones.last);
  const zones = loaded?.zones ?? null;
  const [search, setSearch] = useState("");
  const [requestedPage, setRequestedPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);

  const found = searchZones(zones ?? [], search);
  const on = found.filter((zone) => zone.isActive);
  const off = found.filter((zone) => !zone.isActive);
  const shown = status === "on" ? on : status === "off" ? off : found;
  const current = listPage(shown, requestedPage, PAGE_SIZE);
  const active = (zones ?? []).filter((zone) => zone.isActive);
  const cities = active.reduce((total, zone) => total + zone.cities.length, 0);
  const searching = search.trim() !== "";

  const setStatus = (next: string) => {
    setRequestedPage(1);
    router.replace(next === "all" ? pathname : `${pathname}?status=${next}`, {scroll: false});
  };

  const goToPage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <OrangeTop
        label="Delivery zones"
        title={!zones ? "Where LIA delivers" : active.length === 0 ? "No zone is on" : active.length === 1 ? "1 zone is on" : `${active.length} zones are on`}
        text={active.length === 0 ? "Without a zone, every address uses the standard distance and prices." : `${cities > 0 ? `${cities} ${cities === 1 ? "city" : "cities"}. ` : ""}Each zone has its own distance and prices. Addresses outside them use the standard ones.`}
        action={writable ? {href: `${pathname}/new`, label: "Add a zone"} : null}
      />

      {failed && <LoadFailed text="The delivery zones didn’t load. Check your connection and try again." onRetry={() => void load()} />}

      {zones && zones.length > 0 && (
        <section aria-label="Find a zone" className={`space-y-4 p-4 sm:p-5 ${requestCardClass}`}>
          <label className="relative block">
            <span className="sr-only">Search delivery zones</span>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setRequestedPage(1); }} placeholder="Zone, city or ZIP code" className={`${inputClass} pl-10`} />
          </label>
          <FilterTabs
            label="Filter zones by status"
            tabs={[
              {value: "all", label: "All", count: found.length},
              {...ZONE_STATUS.on, value: "on", count: on.length},
              {...ZONE_STATUS.off, value: "off", count: off.length},
            ]}
            value={status}
            onChange={setStatus}
          />
        </section>
      )}

      <div ref={topRef} className="scroll-mt-20 space-y-5 ">
        {!zones ? !failed && (
          <div role="status" aria-label="Loading delivery zones" className="grid animate-pulse gap-4 motion-reduce:animate-none sm:grid-cols-2">{Array.from({length: 4}, (_, index) => <div key={index} className="h-48 rounded-3xl bg-slate-200/60" />)}</div>
        ) : current.items.length > 0 ? (
          <ul className="grid gap-4 sm:grid-cols-2">
            {current.items.map((zone) => <li key={zone.id} className="min-w-0"><ZoneCard zone={zone} href={`${pathname}/${zone.id}`} /></li>)}
          </ul>
        ) : (
          <div className="rounded-3xl border border-slate-200/80 bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600">
              {searching ? <SearchX aria-hidden="true" className="h-7 w-7" /> : <MapPin aria-hidden="true" className="h-7 w-7" />}
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{searching ? "No matching zones" : zones.length === 0 ? "No delivery zones yet" : status === "on" ? "No zones are on" : "No zones are off"}</h2>
            <p className="mt-1 text-sm text-slate-600">{searching ? "Try another zone, city or ZIP code." : zones.length === 0 ? "Without a zone, every address uses the standard prices." : "Choose All to see every zone."}</p>
            {searching && <button data-admin-read-action type="button" onClick={() => setSearch("")} className={`mt-5 inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 ${focusRing}`}>Clear search</button>}
          </div>
        )}

        {shown.length > PAGE_SIZE && (
          <StorePagination
            label="Delivery zone pages"
            page={current.page}
            pageSize={PAGE_SIZE}
            visibleCount={current.items.length}
            totalCount={shown.length}
            hasNext={current.hasNext}
            disabled={false}
            onPrevious={() => goToPage(current.page - 1)}
            onNext={() => goToPage(current.page + 1)}
          />
        )}
      </div>

      {writable && zones && zones.length > 0 && <MatchAccountsCard />}
    </div>
  );
}
