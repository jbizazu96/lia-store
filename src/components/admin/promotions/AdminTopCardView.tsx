"use client";

/* Which stores the big card at the top of the app's Home may show. */

import {useState} from "react";
import Image from "next/image";
import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {SearchBox} from "@/components/admin/catalog/CatalogParts";
import {focusRing, SwitchField} from "@/components/store/StoreFormFields";
import {SettingsSaveBar} from "@/components/store/settings/SettingsSaveBar";
import {StorePagination} from "@/components/store/StorePagination";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {getTopCardStores} from "@/services/admin/adminBannerService";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import {listPage} from "@/utils/listPage";

const PAGE_SIZE = 15;

export function AdminTopCardView() {
  const writable = useAdminAccess().canWrite("promotions");
  const {application: stores, failed, busy, error, reload, run} = useApplicationReview(getTopCardStores);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  /* Changed switches that are not saved yet. */
  const [changes, setChanges] = useState<Record<string, boolean>>({});
  const isOn = ({id, shown}: {id: string; shown: boolean}) => changes[id] ?? shown;

  const words = search.trim().toLowerCase();
  const found = (stores ?? []).filter(({name, city}) => `${name} ${city}`.toLowerCase().includes(words));
  const current = listPage(found, page, PAGE_SIZE);
  const shown = (stores ?? []).filter(isOn).length;

  const change = (id: string, show: boolean, saved: boolean) => setChanges((current) => {
    const next = {...current, [id]: show};
    /* Switched back to what is saved already. */
    if (show === saved) delete next[id];
    return next;
  });

  const save = () => run("save", async () => {
    await adminWorkspaceClientService.saveHomeTopCard(changes);
    await reload();
    setChanges({});
  }, "Saved. Customers see it in the app now.");

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/admin/promotions" className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 ${focusRing}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Home promotions
      </Link>
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Stores on the top card</h1>
        <p className="mt-1 text-sm leading-6 text-slate-500">The big orange card takes turns with the stores you turn on, from the 6 nearest to each customer. New stores start turned on. A store you turn off stays everywhere else in the app.</p>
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
          {stores.length > PAGE_SIZE && <SearchBox label="Search stores" placeholder="Search by store or city" value={search} onChange={(value) => { setSearch(value); setPage(1); }} />}
          {stores.length > 0 && (
            <p role="status" className="text-sm font-medium text-slate-700">
              {shown === 0 ? "No stores are on, so the big orange card doesn’t show." : `Turned on: ${shown} of ${stores.length}`}
            </p>
          )}
          {current.items.length > 0 ? (
            <fieldset disabled={!writable || busy !== ""} className="min-w-0 rounded-2xl border border-slate-200/80 bg-white">
              <legend className="sr-only">Stores on the top card</legend>
              <ul className="divide-y divide-slate-100">
                {current.items.map((store) => (
                  <li key={store.id} className="flex items-center gap-3 px-4 py-4 sm:gap-4 sm:px-5">
                    <span aria-hidden="true" className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-orange-50 font-semibold text-orange-700">
                      {store.logoUrl ? <Image src={store.logoUrl} alt="" fill sizes="44px" className="object-cover" /> : store.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <SwitchField label={store.name} description={store.city} checked={isOn(store)} onChange={(show) => change(store.id, show, store.shown)} />
                    </div>
                  </li>
                ))}
              </ul>
            </fieldset>
          ) : (
            <p className="rounded-2xl border border-slate-200/80 bg-white px-6 py-12 text-center text-sm text-slate-600">{stores.length === 0 ? "No stores are open to customers yet." : "No store matches your search."}</p>
          )}
          {found.length > PAGE_SIZE && (
            <StorePagination label="Store pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={found.length} hasNext={current.hasNext} disabled={busy !== ""} onPrevious={() => setPage(current.page - 1)} onNext={() => setPage(current.page + 1)} />
          )}
          {Object.keys(changes).length > 0 && <SettingsSaveBar error={error} saving={busy !== ""} onDiscard={() => setChanges({})} onSave={() => void save()} />}
        </>
      )}
    </div>
  );
}
