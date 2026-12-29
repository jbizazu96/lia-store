"use client";

import {useCallback, useRef, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {Bike, ChevronRight, Store, UtensilsCrossed} from "lucide-react";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {APPLICATION_STATUSES, reviewStatusFrom} from "@/config/applicationStatus";
import {isStoreKind, resolveStoreKind, STORE_KIND_CONFIG, STORE_KINDS} from "@/config/storeKinds";
import {useListBatches} from "@/hooks/useListBatches";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminApplicationCounts, AdminApplicationListItem} from "@/types/adminWorkspace";
import {listPage} from "@/utils/listPage";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const PAGE_SIZE = 15;
const secondaryButton = `inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 ${focusRing}`;

type ApplicationType = "store" | "driver";

const COPY = {
  store: {title: "Store applications", subtitle: "Review new stores and manage the ones on LIA", people: "stores", icon: Store},
  driver: {title: "Driver applications", subtitle: "Review new drivers and manage the ones on LIA", people: "drivers", icon: Bike},
};

function ApplicationRow({type, application, href}: {type: ApplicationType; application: AdminApplicationListItem; href: string}) {
  const kind = type === "store" ? resolveStoreKind(application.storeKind) : null;
  const Icon = kind === "restaurant" ? UtensilsCrossed : COPY[type].icon;
  const place = [application.city, application.state].filter(Boolean).join(", ");
  const details = kind ? [STORE_KIND_CONFIG[kind].shortLabel, application.ownerName, place] : [place || "Location not given"];

  return (
    <Link href={href} className="group flex items-center gap-3 px-4 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Icon aria-hidden="true" className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-semibold text-slate-900">{application.name}</span>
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
  const [requestedPage, setRequestedPage] = useState(1);
  const [counts, setCounts] = useState<AdminApplicationCounts | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const {items: applications, loading, failed, hasMore, loadMore, reload} = useListBatches(useCallback(async (cursor?: string) => {
    const result = type === "store"
      ? await adminWorkspaceClientService.getStoreApplications(status, cursor, kind)
      : await adminWorkspaceClientService.getDriverApplications(status, cursor);
    setCounts(result.counts);
    return {items: result.applications, nextCursor: result.nextCursor};
  }, [kind, status, type]));
  const current = listPage(applications, requestedPage, PAGE_SIZE);

  /* Filters live in the address, so coming back from an application keeps them. */
  const setFilters = (next: {status?: string; kind?: string}) => {
    const values = {status, kind: kind ?? "", ...next};
    const query = new URLSearchParams({status: values.status, ...(values.kind ? {kind: values.kind} : {})});
    setRequestedPage(1);
    router.replace(`${pathname}?${query}`, {scroll: false});
  };

  const goToPage = async (page: number) => {
    if (page * PAGE_SIZE > applications.length && hasMore && !await loadMore()) return;
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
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

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs label={`Filter ${people} by status`} tabs={tabs} value={status} onChange={(value) => setFilters({status: value})} />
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

      <div ref={topRef} aria-busy={loading} className="scroll-mt-20 space-y-5 md:scroll-mt-8">
        {failed && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">The {people} didn’t load. Check your connection and try again.</p>
            <button data-admin-read-action type="button" disabled={loading} onClick={() => void (applications.length > 0 && hasMore ? loadMore() : reload())} className={secondaryButton}>Try again</button>
          </div>
        )}

        {loading && applications.length === 0 ? (
          <div role="status" aria-label={`Loading ${people}`} className="animate-pulse divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
            {Array.from({length: 4}, (_, index) => (
              <div key={index} className="flex items-center gap-4 px-5 py-5">
                <span className="h-11 w-11 rounded-xl bg-slate-100" />
                <span className="h-4 w-1/2 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : current.items.length > 0 ? (
          <ul className={`divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-opacity ${loading ? "opacity-60" : ""}`}>
            {current.items.map((application) => <li key={application.id}><ApplicationRow type={type} application={application} href={`${pathname}/${application.id}?from=${status}${kind ? `&kind=${kind}` : ""}`} /></li>)}
          </ul>
        ) : !failed && (
          <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Icon aria-hidden="true" className="h-7 w-7" /></span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{status === "pending_review" ? "Nothing to review" : `No ${status} ${people}`}</h2>
            <p className="mt-1 text-sm text-slate-500">{kind ? "Try another status or kind of store." : status === "pending_review" ? "New applications will show up here." : `Choose another status to see more ${people}.`}</p>
          </div>
        )}

        {(applications.length > PAGE_SIZE || (hasMore && applications.length > 0)) && (
          <StorePagination
            label="Application pages"
            page={current.page}
            pageSize={PAGE_SIZE}
            visibleCount={current.items.length}
            totalCount={hasMore ? null : applications.length}
            hasNext={current.hasNext || hasMore}
            disabled={loading}
            onPrevious={() => void goToPage(current.page - 1)}
            onNext={() => void goToPage(current.page + 1)}
          />
        )}
      </div>
    </div>
  );
}
