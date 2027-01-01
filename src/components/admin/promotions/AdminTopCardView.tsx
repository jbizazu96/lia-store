"use client";

/* Which stores the big card at the top of the app's Home may show, when, and how they take turns. */

import {useState} from "react";
import {BackLink} from "@/components/admin/BackLink";
import {ListSkeleton, SearchBox} from "@/components/admin/catalog/CatalogParts";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {NumberSelect} from "@/components/admin/promotions/NumberSelect";
import {TopCardPreview} from "@/components/admin/promotions/TopCardPreview";
import {TopCardStoreRow, type DatesDraft} from "@/components/admin/promotions/TopCardStoreRow";
import {LoadFailed, requestCardClass} from "@/components/admin/requests/RequestParts";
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
    <div className="mx-auto max-w-6xl space-y-5">
      <BackLink href="/promotions" label="Home promotions" />
      <OrangeTop
        label="Top card"
        title={!stores ? "Stores on the top card" : stores.length === 0 ? "No stores are open yet" : on.length === 0 ? "No stores are on" : on.length === stores.length ? `All ${stores.length === 1 ? "stores" : `${stores.length} stores`} are on` : `${on.length} of ${stores.length} stores are on`}
        text={later ? `${later === 1 ? "1 starts" : `${later} start`} later. New stores start turned on.` : "Each customer sees the ones nearest to them. New stores start turned on."}
      />

      {failed && <LoadFailed text="The stores didn’t load. Check your connection and try again." onRetry={() => void reload()} />}

      {!stores ? !failed && <ListSkeleton label="Loading stores" /> : (
        <>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
            <div className="min-w-0 space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Stores</h2>
                <p className="mt-0.5 text-sm text-slate-600">A store that is off stays everywhere else in the app. Add dates to show it later or only for a while; it turns off by itself when it ends. {timeZoneNote()}</p>
              </div>
              {stores.length > PAGE_SIZE && <SearchBox label="Search stores" placeholder="Search by store or city" value={search} onChange={(value) => { setSearch(value); setPage(1); }} />}
              {current.items.length > 0 ? (
                <fieldset disabled={!writable || busy !== ""} className={`min-w-0 ${requestCardClass}`}>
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
                <p className={`px-6 py-12 text-center text-sm text-slate-600 ${requestCardClass}`}>{stores.length === 0 ? "No stores are open to customers yet." : "No store matches your search."}</p>
              )}
              {found.length > PAGE_SIZE && (
                <StorePagination label="Store pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={found.length} hasNext={current.hasNext} disabled={busy !== ""} onPrevious={() => setPage(current.page - 1)} onNext={() => setPage(current.page + 1)} />
              )}
            </div>

            {layout && (
              <aside className={`order-first p-4 sm:p-5 lg:sticky lg:top-20 lg:order-last ${requestCardClass}`}>
                <h2 className="text-lg font-semibold text-slate-900">How it moves</h2>
                <div className="mt-3"><TopCardPreview names={on.filter((store) => drafts[store.id] || statusOf(store) !== "scheduled").slice(0, layout.storesShown).map(({name}) => name)} seconds={layout.slideSeconds} /></div>
                <p className="mt-2 text-sm text-slate-600">An example. Customers also see a product of the store, and can swipe.</p>
                <fieldset disabled={!writable || busy !== ""} className="mt-5 min-w-0 space-y-5">
                  <NumberSelect id="top-seconds" label="Change stores every" limits={TOP_CARD_LIMITS.slideSeconds} value={layout.slideSeconds} words={(seconds) => `${seconds} seconds`} onChange={(slideSeconds) => setLayout({...layout, slideSeconds})} />
                  <NumberSelect id="top-stores" label="Stores that take turns" hint={layout.storesShown === 1 ? "The nearest store, with a few of its products in turn." : "The nearest ones that are on."} limits={TOP_CARD_LIMITS.storesShown} value={layout.storesShown} words={(count) => count === 1 ? "1 store" : `Up to ${count} stores`} onChange={(storesShown) => setLayout({...layout, storesShown})} />
                </fieldset>
              </aside>
            )}
          </div>
          {changed && <SettingsSaveBar error={error} saving={busy !== ""} onDiscard={discard} onSave={save} />}
        </>
      )}
    </div>
  );
}
