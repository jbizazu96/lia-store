"use client";

import {useCallback, useEffect, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {AdminList} from "@/components/admin/list/AdminList";
import {AdminSearchForm, type AdminSearch} from "@/components/admin/list/AdminSearchForm";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {applicationIcon, ApplicationRow, StoreCard} from "@/components/admin/review/ApplicationRows";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {APPLICATION_STATUSES, reviewStatusFrom} from "@/config/applicationStatus";
import {isStoreKind, STORE_KIND_CONFIG, STORE_KINDS} from "@/config/storeKinds";
import {usePagedList} from "@/hooks/usePagedList";
import {adminWorkspaceClientService as workspace} from "@/services/admin/adminWorkspaceClientService";
import type {AdminApplicationCounts, AdminApplicationListItem} from "@/types/adminWorkspace";
import {isLiasTurn, turnHeading, type ApplicationType} from "@/utils/applications";
import {timeSince} from "@/utils/waitingTime";

/* Kept here so going back from an application keeps the search. */
const remembered: Record<ApplicationType, AdminSearch | null> = {store: null, driver: null};

const COPY = {
  store: {label: "Stores", one: "store", many: "stores", search: "Store name"},
  driver: {label: "Drivers", one: "driver", many: "drivers", search: "Driver first or last name"},
};
const ON_LIA = 6;

type Counts = AdminApplicationCounts | null;

/** What the orange top says: who waits for LIA, and where to start. */
function topWords(type: ApplicationType, {pathname, counts, waiting}: {pathname: string; counts: Counts; waiting: AdminApplicationListItem[] | null}) {
  const {label, one, many} = COPY[type];
  const some = (count: number) => `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
  if (waiting) {
    const yours = waiting.filter(({step}) => isLiasTurn(step));
    const since = yours[0] && timeSince(yours[0].submittedAt);
    const others = waiting.filter(({step}) => !isLiasTurn(step) && step !== "unsent").length;
    return yours.length > 0 ? {
      label,
      title: `${some(yours.length)} ${yours.length === 1 ? "is" : "are"} waiting for you`,
      text: since ? `The longest wait is ${since}.` : "They want to join LIA.",
      action: {href: `${pathname}/${yours[0].id}`, label: `Review ${yours[0].name}`},
    } : {
      label,
      title: `No ${one} is waiting for you`,
      text: others > 0 ? `${some(others)} still ${others === 1 ? "has" : "have"} something to do first.` : `New ${many} show up here when they send their application.`,
    };
  }
  const asking = counts?.pending_review ?? 0;
  return {
    label,
    title: !counts ? `${label} on LIA` : asking > 0 ? `${some(asking)} ${asking === 1 ? "wants" : "want"} to join LIA` : `${label} on LIA`,
    text: asking > 0 ? "See what each one is waiting for." : `New ${many} and the ones already on LIA.`,
    action: asking > 0 ? {href: `${pathname}?status=pending_review`, label: "See who is waiting"} : null,
  };
}

/** Some of those on LIA, so that the page isn't empty when nobody waits. */
function OnLia({type, pathname}: {type: ApplicationType; pathname: string}) {
  const [approved, setApproved] = useState<AdminApplicationListItem[]>([]);
  useEffect(() => {
    let current = true;
    void (type === "store" ? workspace.getStoreApplications("approved") : workspace.getDriverApplications("approved"))
      .then(({applications}) => { if (current) setApproved(applications.slice(0, ON_LIA)); })
      .catch((error) => console.error("Failed to load who is on LIA:", error));
    return () => { current = false; };
  }, [type]);

  if (approved.length === 0) return null;
  const href = (id: string) => `${pathname}/${id}?from=approved`;
  return (
    <section aria-labelledby="on-lia-heading" className="space-y-3 pt-2">
      <div className="flex items-center justify-between gap-4">
        <h2 id="on-lia-heading" className="text-lg font-semibold text-slate-900">{COPY[type].label} on LIA</h2>
        <Link href={`${pathname}?status=approved`} className={`rounded-md text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>See all</Link>
      </div>
      {type === "store"
        ? <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{approved.map((store) => <li key={store.id} className="min-w-0"><StoreCard store={store} href={href(store.id)} /></li>)}</ul>
        : <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white">{approved.map((driver) => <li key={driver.id}><ApplicationRow type="driver" application={driver} href={href(driver.id)} /></li>)}</ul>}
    </section>
  );
}

/** Stores or drivers: who waits for LIA first, and everyone by status. */
export function ApplicationsView({type}: {type: ApplicationType}) {
  const {one, many, search: placeholder} = COPY[type];
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = reviewStatusFrom(params.get("status")) ?? "pending_review";
  const requestedKind = params.get("kind") ?? "";
  const kind = type === "store" && isStoreKind(requestedKind) ? requestedKind : undefined;
  const [counts, setCounts] = useState<Counts>(null);
  const [search, setSearch] = useState(remembered[type]);

  const toBatch = useCallback((result: {applications: AdminApplicationListItem[]; counts: AdminApplicationCounts; nextCursor: string | null}) => {
    setCounts(result.counts);
    return {items: result.applications, nextCursor: result.nextCursor};
  }, []);
  const list = usePagedList(
    useCallback(async (cursor?: string) => toBatch(type === "store"
      ? await workspace.getStoreApplications(status, cursor, kind, search?.words)
      : await workspace.getDriverApplications(status, cursor, search?.words)), [kind, search, status, toBatch, type]),
    useCallback(() => {
      const last = type === "store"
        ? workspace.getStoreApplications.last(status, undefined, kind, search?.words)
        : workspace.getDriverApplications.last(status, undefined, search?.words);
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

  const waitingList = status === "pending_review" && !search;
  /* While another status loads, the rows are still those of the last one. */
  const loaded = list.items.length > 0 ? list.items.every((item) => item.status === "pending_review") : !list.loading && !list.failed;
  /* The server counts every kind together and does not count suspended ones. */
  const tabs = APPLICATION_STATUSES.map((tab) => ({
    ...tab,
    label: tab.value === "pending_review" ? "Waiting" : tab.value === "approved" ? "On LIA" : tab.label,
    count: kind || !counts || tab.value === "suspended" ? undefined : counts[tab.value],
  }));
  const showCards = type === "store" && status === "approved" && !search;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <OrangeTop {...topWords(type, {pathname, counts, waiting: waitingList && !kind && loaded ? list.items : null})} />

      {/* The key empties the box when a status or kind clears the search. */}
      <AdminSearchForm key={search ? "searching" : "empty"} label={`Search ${many}`} placeholder={placeholder} value={search} busy={list.loading} onSearch={changeSearch} />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs label={`Filter ${many} by status`} tabs={tabs} value={search ? "" : status} onChange={(value) => setFilters({status: value})} />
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
        people={many}
        rowKey={(application) => application.id}
        cards={showCards && loadedStatus(list.items, "approved")}
        heading={waitingList ? ({step}) => turnHeading(type, step) : undefined}
        empty={{
          icon: applicationIcon[type],
          title: search ? `No matching ${many}` : waitingList ? "Nobody is waiting" : status === "approved" ? `No ${many} on LIA yet` : `No ${status} ${many}`,
          text: search ? "Try the start of the name." : kind ? "Try another status or kind of store." : waitingList ? "New applications show up here." : status === "approved" ? `A ${one} shows up here once you approve it.` : `Choose another status to see more ${many}.`,
        }}
      >
        {(application) => {
          const href = `${pathname}/${application.id}?from=${status}${kind ? `&kind=${kind}` : ""}`;
          return showCards && application.status === "approved"
            ? <StoreCard store={application} href={href} />
            : <ApplicationRow type={type} application={application} showStatus={search !== null} href={href} />;
        }}
      </AdminList>

      {waitingList && !kind && !list.loading && !list.failed && !list.items.some(({step}) => isLiasTurn(step)) && <OnLia type={type} pathname={pathname} />}
    </div>
  );
}

const loadedStatus = (items: AdminApplicationListItem[], status: string) => items.every((item) => item.status === status);
