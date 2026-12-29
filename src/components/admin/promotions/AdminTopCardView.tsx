"use client";

/* Which stores the big card at the top of the app's Home may show, when, and how they take turns. */

import {useState} from "react";
import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {SearchBox} from "@/components/admin/catalog/CatalogParts";
import {NumberSelect} from "@/components/admin/promotions/NumberSelect";
import {TopCardStoreRow, type DatesDraft} from "@/components/admin/promotions/TopCardStoreRow";
import {focusRing, FormCard} from "@/components/store/StoreFormFields";
import {SettingsSaveBar} from "@/components/store/settings/SettingsSaveBar";
import {StorePagination} from "@/components/store/StorePagination";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {getTopCard} from "@/services/admin/adminBannerService";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminTopCardStore} from "@/types/adminWorkspace";
import {TOP_CARD_LIMITS, type HomeTopCardLayout} from "@/types/homePromotion";
import {bannerStatus, datesProblem, fromLocalInput, timeZoneNote, toLocalInput} from "@/utils/homeBanners";
import {listPage} from "@/utils/listPage";

const PAGE_SIZE = 15;
const savedDates = ({startsAt, endsAt}: AdminTopCardStore): DatesDraft => ({starts: toLocalInput(startsAt), ends: toLocalInput(endsAt)});

export function AdminTopCardView() {
  const writable = useAdminAccess().canWrite("promotions");
  const {application: loaded, failed, busy, error, setError, reload, run} = useApplicationReview(getTopCard);
  const stores = loaded?.stores;
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  /* What is changed here and not saved yet. */
  const [changes, setChanges] = useState<Record<string, boolean>>({});
  const [drafts, setDrafts] = useState<Record<string, DatesDraft>>({});
  const [newLayout, setLayout] = useState<HomeTopCardLayout | null>(null);
  const layout = newLayout ?? loaded?.layout;

  const statusOf = (store: AdminTopCardStore) => bannerStatus({...store, isActive: store.shown}, loaded?.loadedAt);
  /* A store turns off when it ends. */
  const wasOn = (store: AdminTopCardStore) => store.shown && statusOf(store) !== "ended";
  const isOn = (store: AdminTopCardStore) => changes[store.id] ?? wasOn(store);
  const problemOf = ({id}: AdminTopCardStore) => drafts[id] ? datesProblem(drafts[id].starts, drafts[id].ends, true) : null;
  const newDates = (stores ?? []).filter((store) => {
    const saved = savedDates(store);
    const draft = drafts[store.id];
    return draft && isOn(store) && (draft.starts !== saved.starts || draft.ends !== saved.ends);
  });
  const layoutChanged = Boolean(newLayout && (newLayout.slideSeconds !== loaded?.layout.slideSeconds || newLayout.storesShown !== loaded.layout.storesShown));
  const changed = Object.keys(changes).length > 0 || newDates.length > 0 || layoutChanged;

  const words = search.trim().toLowerCase();
  const found = (stores ?? []).filter(({name, city}) => `${name} ${city}`.toLowerCase().includes(words));
  const current = listPage(found, page, PAGE_SIZE);
  const on = (stores ?? []).filter(isOn);
  const later = on.filter((store) => !drafts[store.id] && statusOf(store) === "scheduled").length;

  const setDates = (id: string, dates: DatesDraft | null) => {
    setError("");
    setDrafts((current) => {
      const next = {...current};
      if (dates) next[id] = dates;
      else delete next[id];
      return next;
    });
  };

  const change = (store: AdminTopCardStore, show: boolean) => {
    setChanges((current) => {
      const next = {...current, [store.id]: show};
      /* Switched back to what is saved already. */
      if (show === wasOn(store)) delete next[store.id];
      return next;
    });
    /* Dates that are over would keep it off, so it starts again without them. */
    setDates(store.id, show && statusOf(store) === "ended" ? {starts: "", ends: ""} : null);
  };

  const discard = () => {
    setChanges({});
    setDrafts({});
    setLayout(null);
    setError("");
  };

  const save = () => {
    const wrong = newDates.find(problemOf);
    if (wrong) {
      setError(`Check the dates of ${wrong.name}.`);
      return;
    }
    void run("save", async () => {
      await adminWorkspaceClientService.saveHomeTopCard({
        changes,
        dates: Object.fromEntries(newDates.map((store) => {
          const {starts, ends} = drafts[store.id];
          return [store.id, {startsAt: fromLocalInput(starts), endsAt: fromLocalInput(ends)}];
        })),
        ...(layoutChanged && newLayout ? {layout: newLayout} : {}),
      });
      await reload();
      discard();
    }, "Saved. The app follows it now.");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/admin/promotions" className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 ${focusRing}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Home promotions
      </Link>
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Stores on the top card</h1>
        <p className="mt-1 text-sm leading-6 text-slate-500">The big orange card takes turns with the stores you turn on, from the 6 nearest to each customer. New stores start turned on. A store that is off stays everywhere else in the app.</p>
      </header>

      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">The stores didn’t load. Check your connection and try again.</p>
          <button data-admin-read-action type="button" onClick={() => void reload()} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
        </div>
      )}

      {!stores ? !failed && (
        <div role="status" aria-label="Loading stores" className="animate-pulse divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
          {Array.from({length: 4}, (_, index) => <div key={index} className="flex items-center gap-4 px-5 py-5"><span className="h-11 w-11 rounded-xl bg-slate-100" /><span className="h-4 w-1/2 rounded bg-slate-100" /></div>)}
        </div>
      ) : (
        <>
          {layout && (
            <FormCard title="How the card moves" description="The stores take turns by themselves. Customers can swipe them too.">
              <fieldset disabled={!writable || busy !== ""} className="grid min-w-0 gap-5 sm:grid-cols-2">
                <NumberSelect id="top-seconds" label="Change stores every" limits={TOP_CARD_LIMITS.slideSeconds} value={layout.slideSeconds} words={(seconds) => `${seconds} seconds`} onChange={(slideSeconds) => setLayout({...layout, slideSeconds})} />
                <NumberSelect id="top-stores" label="Stores that take turns" hint={layout.storesShown === 1 ? "The nearest store, with a few of its products in turn." : "The nearest ones that are on."} limits={TOP_CARD_LIMITS.storesShown} value={layout.storesShown} words={(count) => count === 1 ? "1 store" : `Up to ${count} stores`} onChange={(storesShown) => setLayout({...layout, storesShown})} />
              </fieldset>
            </FormCard>
          )}
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Stores</h2>
            <p className="mt-0.5 text-sm text-slate-500">Add dates to show a store later or only for a while. It turns off by itself when it ends. {timeZoneNote()}</p>
          </div>
          {stores.length > PAGE_SIZE && <SearchBox label="Search stores" placeholder="Search by store or city" value={search} onChange={(value) => { setSearch(value); setPage(1); }} />}
          {stores.length > 0 && (
            <p role="status" className="text-sm font-medium text-slate-700">
              {on.length === 0 ? "No stores are on, so the big orange card doesn’t show." : `Turned on: ${on.length} of ${stores.length}${later ? `. ${later === 1 ? "1 starts" : `${later} start`} later.` : ""}`}
            </p>
          )}
          {current.items.length > 0 ? (
            <fieldset disabled={!writable || busy !== ""} className="min-w-0 rounded-2xl border border-slate-200/80 bg-white">
              <legend className="sr-only">Stores on the top card</legend>
              <ul className="divide-y divide-slate-100">
                {current.items.map((store) => (
                  <TopCardStoreRow
                    key={store.id}
                    store={store}
                    on={isOn(store)}
                    status={statusOf(store)}
                    draft={drafts[store.id]}
                    problem={problemOf(store)}
                    writable={writable}
                    onSwitch={(show) => change(store, show)}
                    onEditDates={() => setDates(store.id, savedDates(store))}
                    onDates={(dates) => setDates(store.id, dates)}
                  />
                ))}
              </ul>
            </fieldset>
          ) : (
            <p className="rounded-2xl border border-slate-200/80 bg-white px-6 py-12 text-center text-sm text-slate-600">{stores.length === 0 ? "No stores are open to customers yet." : "No store matches your search."}</p>
          )}
          {found.length > PAGE_SIZE && (
            <StorePagination label="Store pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={found.length} hasNext={current.hasNext} disabled={busy !== ""} onPrevious={() => setPage(current.page - 1)} onNext={() => setPage(current.page + 1)} />
          )}
          {changed && <SettingsSaveBar error={error} saving={busy !== ""} onDiscard={discard} onSave={save} />}
        </>
      )}
    </div>
  );
}
