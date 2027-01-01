"use client";

import {useCallback, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {Bike, ChevronRight, Store, UtensilsCrossed} from "lucide-react";
import {AdminList} from "@/components/admin/list/AdminList";
import {AdminSearchForm, type AdminSearch} from "@/components/admin/list/AdminSearchForm";
import {inputClass} from "@/components/store/StoreFormFields";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {APPLICATION_STATUSES, reviewStatusFrom} from "@/config/applicationStatus";
import {isStoreKind, resolveStoreKind, STORE_KIND_CONFIG, STORE_KINDS} from "@/config/storeKinds";
import {usePagedList} from "@/hooks/usePagedList";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminApplicationCounts, AdminApplicationListItem} from "@/types/adminWorkspace";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

/* Kept here so going back from an application keeps the search. */
const remembered: Record<ApplicationType, AdminSearch | null> = {store: null, driver: null};

type ApplicationType = "store" | "driver";

const COPY = {
  store: {title: "Store applications", subtitle: "Review new stores and manage the ones on LIA", people: "stores", icon: Store},
  driver: {title: "Driver applications", subtitle: "Review new drivers and manage the ones on LIA", people: "drivers", icon: Bike},
};

function ApplicationRow({type, application, href, showStatus}: {type: ApplicationType; application: AdminApplicationListItem; href: string; showStatus: boolean}) {
  const status = showStatus && APPLICATION_STATUSES.find(({value}) => value === application.status);
  const kind = type === "store" ? resolveStoreKind(application.storeKind) : null;
  const Icon = kind === "restaurant" ? UtensilsCrossed : COPY[type].icon;
  const place = [application.city, application.state].filter(Boolean).join(", ");
  const details = kind ? [STORE_KIND_CONFIG[kind].shortLabel, application.ownerName, place] : [place || "Location not given"];

  return (
    <Link href={href} className="group flex items-center gap-3 px-4 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Icon aria-hidden="true" className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 break-words text-sm font-semibold text-slate-900">{application.name}</span>
          {status && <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status.color}`}>{status.label}</span>}
        </span>
        <span className="mt-0.5 block break-words text-sm text-slate-600">{details.filter(Boolean).join(" · ")}</span>
        <span className="mt-1 block text-xs text-slate-500">{application.submittedAt ? `Applied ${formatOrderDateOnly(new Date(application.submittedAt))}` : "Application not sent yet"}</span>
      </span>
      <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
    </Link>
  );
}

/** The list of store or driver applications, by review status. */
export function ApplicationsView({type}: {type: ApplicationType}) {
  const {title, subtitle, people, icon: Icon} = COPY[type];
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = reviewStatusFrom(params.get("status")) ?? "pending_review";
  const requestedKind = params.get("kind") ?? "";
  const kind = type === "store" && isStoreKind(requestedKind) ? requestedKind : undefined;
  const [counts, setCounts] = useState<AdminApplicationCounts | null>(null);
  const [search, setSearch] = useState(remembered[type]);

  const toBatch = useCallback((result: {applications: AdminApplicationListItem[]; counts: AdminApplicationCounts; nextCursor: string | null}) => {
    setCounts(result.counts);
    return {items: result.applications, nextCursor: result.nextCursor};
  }, []);
  const list = usePagedList(
    useCallback(async (cursor?: string) => toBatch(type === "store"
      ? await adminWorkspaceClientService.getStoreApplications(status, cursor, kind, search?.words)
      : await adminWorkspaceClientService.getDriverApplications(status, cursor, search?.words)), [kind, search, status, toBatch, type]),
    useCallback(() => {
      const last = type === "store"
        ? adminWorkspaceClientService.getStoreApplications.last(status, undefined, kind, search?.words)
        : adminWorkspaceClientService.getDriverApplications.last(status, undefined, search?.words);
      return last && toBatch(last);
    }, [kind, search, status, toBatch, type]),
  );
  const changeSearch = (next: AdminSearch | null) => {
    remembered[type] = next;
    list.firstPage();
    setSearch(next);
  };

  /* Filters live in the address, so coming back from an application keeps them. */
  const setFilters = (next: {status?: string; kind?: string}) => {
    const values = {status, kind: kind ?? "", ...next};
    const query = new URLSearchParams({status: values.status, ...(values.kind ? {kind: values.kind} : {})});
    changeSearch(null);
    router.replace(`${pathname}?${query}`, {scroll: false});
  };

  /* The server counts every kind together and does not count suspended ones. */
  const tabs = APPLICATION_STATUSES.map((tab) => ({
    ...tab,
    count: kind || !counts || tab.value === "suspended" ? undefined : counts[tab.value],
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </header>

      {/* The key empties the box when a status or kind clears the search. */}
      <AdminSearchForm key={search ? "searching" : "empty"} label={`Search ${people}`} placeholder={type === "store" ? "Store name" : "Driver first or last name"} value={search} busy={list.loading} onSearch={changeSearch} />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs label={`Filter ${people} by status`} tabs={tabs} value={search ? "" : status} onChange={(value) => setFilters({status: value})} />
        {type === "store" && (
          <label className="block shrink-0 sm:w-56">
            <span className="sr-only">Kind of store</span>
            <select value={kind ?? ""} onChange={(event) => setFilters({kind: event.target.value})} className={inputClass}>
              <option value="">All kinds of stores</option>
              {STORE_KINDS.map((value) => <option key={value} value={value}>{STORE_KIND_CONFIG[value].shortLabel}</option>)}
            </select>
          </label>
        )}
      </div>

      <AdminList
        list={list}
        people={people}
        rowKey={(application) => application.id}
        empty={{
          icon: Icon,
          title: search ? `No matching ${people}` : status === "pending_review" ? "Nothing to review" : `No ${status} ${people}`,
          text: search ? "Try the start of the name." : kind ? "Try another status or kind of store." : status === "pending_review" ? "New applications will show up here." : `Choose another status to see more ${people}.`,
        }}
      >
        {(application) => <ApplicationRow type={type} application={application} showStatus={search !== null} href={`${pathname}/${application.id}?from=${status}${kind ? `&kind=${kind}` : ""}`} />}
      </AdminList>
    </div>
  );
}
