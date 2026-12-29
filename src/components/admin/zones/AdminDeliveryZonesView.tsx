"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {AlertCircle, ChevronRight, MapPin, Plus, Search, SearchX} from "lucide-react";
import {MatchAccountsCard} from "@/components/admin/zones/MatchAccountsCard";
import {ZONE_STATUS, ZoneStatusBadge} from "@/components/admin/zones/ZoneParts";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {DeliveryZone} from "@/types/deliveryZone";
import {searchZones, zoneHasArea, zoneSummary} from "@/utils/deliveryZones";
import {listPage} from "@/utils/listPage";

const PAGE_SIZE = 15;
const primaryLink = `inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-orange-700 ${focusRing}`;

function ZoneRow({zone, href}: {zone: DeliveryZone; href: string}) {
  return (
    <Link href={href} className="group flex items-center gap-3 px-4 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5">
      <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center self-start rounded-xl ${zone.isActive ? "bg-orange-50 text-orange-600" : "bg-slate-100 text-slate-500"}`}>
        <MapPin className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 break-words text-sm font-semibold text-slate-900">{zone.name}</span>
          <span className="text-sm text-slate-500">{zone.primaryStateCode}</span>
          <ZoneStatusBadge active={zone.isActive} />
        </span>
        <span className="mt-0.5 block text-sm text-slate-600">{zoneSummary(zone)}</span>
        {zoneHasArea(zone)
          ? zone.cities.length > 0 && <span className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{zone.cities.map((city) => city.name).join(", ")}</span>
          : <span className="mt-1 flex items-center gap-1.5 text-xs font-medium text-amber-800"><AlertCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /> Add a city or ZIP code so addresses can match</span>}
      </span>
      <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
    </Link>
  );
}

export function AdminDeliveryZonesView() {
  const router = useRouter();
  const pathname = usePathname();
  const requestedStatus = useSearchParams().get("status");
  const status = requestedStatus === "on" || requestedStatus === "off" ? requestedStatus : "all";
  const writable = useAdminAccess().canWrite("delivery_zones");
  const [zones, setZones] = useState<DeliveryZone[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [requestedPage, setRequestedPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setZones((await adminWorkspaceClientService.getDeliveryZones()).zones);
    } catch (reason) {
      console.error("Failed to load delivery zones:", reason);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  const found = searchZones(zones ?? [], search);
  const on = found.filter((zone) => zone.isActive);
  const off = found.filter((zone) => !zone.isActive);
  const shown = status === "on" ? on : status === "off" ? off : found;
  const current = listPage(shown, requestedPage, PAGE_SIZE);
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
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Delivery zones</h1>
          <p className="mt-1 text-sm text-slate-500">The areas LIA delivers in, with their own distance and prices</p>
        </div>
        {writable && <Link href={`${pathname}/new`} className={primaryLink}><Plus aria-hidden="true" className="h-4 w-4" /> Add zone</Link>}
      </header>

      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">The delivery zones didn’t load. Check your connection and try again.</p>
          <button data-admin-read-action type="button" onClick={() => void load()} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
        </div>
      )}

      {zones && zones.length > 0 && (
        <div className="space-y-3">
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
        </div>
      )}

      <div ref={topRef} className="scroll-mt-20 space-y-5 md:scroll-mt-8">
        {!zones ? !failed && (
          <div role="status" aria-label="Loading delivery zones" className="animate-pulse divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
            {Array.from({length: 5}, (_, index) => (
              <div key={index} className="flex items-center gap-4 px-5 py-5">
                <span className="h-11 w-11 rounded-xl bg-slate-100" />
                <span className="h-4 w-1/2 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : current.items.length > 0 ? (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            {current.items.map((zone) => <li key={zone.id}><ZoneRow zone={zone} href={`${pathname}/${zone.id}`} /></li>)}
          </ul>
        ) : (
          <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600">
              {searching ? <SearchX aria-hidden="true" className="h-7 w-7" /> : <MapPin aria-hidden="true" className="h-7 w-7" />}
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{searching ? "No matching zones" : zones.length === 0 ? "No delivery zones yet" : status === "on" ? "No zones are on" : "No zones are off"}</h2>
            <p className="mt-1 text-sm text-slate-500">{searching ? "Try another zone, city or ZIP code." : zones.length === 0 ? "Without a zone, every address uses the standard prices." : "Choose All to see every zone."}</p>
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
