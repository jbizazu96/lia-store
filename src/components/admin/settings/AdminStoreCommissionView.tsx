"use client";

import {useCallback, useRef, useState} from "react";
import {LoaderCircle} from "lucide-react";
import {NumberSetting, SettingsCard, SettingsFormBody, SettingsLoadProblem, SettingsPage} from "@/components/admin/settings/SettingsParts";
import {StoreDialog} from "@/components/store/StoreDialog";
import {FormField, focusRing, inputClass} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useListBatches} from "@/hooks/useListBatches";
import {useSettingsForm, type SettingsValues} from "@/hooks/useSettingsForm";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminCommissionSettings} from "@/types/adminWorkspace";
import {formatCents} from "@/utils/adminPrices";
import {listPage} from "@/utils/listPage";
import {numberProblem, numberToText, textToNumber, type NumberRule} from "@/utils/settingsNumbers";

type CommissionStore = AdminCommissionSettings["stores"][number];

const PAGE_SIZE = 15;
const RATE: NumberRule = {label: "LIA keeps", kind: "basisPoints", min: 0, max: 50};
const RULES = {rate: RATE};
const EXAMPLE_CENTS = 10_000;

const load = () => adminWorkspaceClientService.getCommissionSettings();
const toValues = (saved: AdminCommissionSettings): SettingsValues => ({rate: numberToText(saved.defaultStoreCommissionBasisPoints, RATE)});
const save = (values: SettingsValues) => adminWorkspaceClientService.saveDefaultStoreCommission(textToNumber(String(values.rate), RATE));

function StoreRateDialog({store, standard, onSaved, onClose}: {store: CommissionStore; standard: string; onSaved: (basisPoints: number | null) => void; onClose: () => void}) {
  const [rate, setRate] = useState(numberToText(store.overrideBasisPoints, RATE));
  const [busy, setBusy] = useState<"" | "own" | "standard">("");
  const [error, setError] = useState("");

  const saveRate = async (basisPoints: number | null) => {
    setBusy(basisPoints === null ? "standard" : "own");
    setError("");
    try {
      await adminWorkspaceClientService.saveStoreCommissionOverride(store.id, basisPoints);
      onSaved(basisPoints);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The rate couldn’t be saved. Please try again.");
      setBusy("");
    }
  };
  const submit = () => {
    const problem = numberProblem(rate, RATE);
    if (problem) setError(problem);
    else void saveRate(textToNumber(rate, RATE));
  };
  const spinner = <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />;

  return (
    <StoreDialog
      title={store.name}
      closeOnOutsideTap={false}
      onClose={() => { if (!busy) onClose(); }}
      actions={(
        <>
          <button type="button" disabled={busy !== ""} onClick={onClose} className={`h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}>Cancel</button>
          <button type="submit" form="store-rate" disabled={busy !== ""} className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>{busy === "own" && spinner} Save rate</button>
        </>
      )}
    >
      <form id="store-rate" noValidate onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <FormField id="store-rate-value" label="LIA keeps, in %" error={error || undefined}>
          {(control) => <input {...control} autoFocus inputMode="decimal" autoComplete="off" value={rate} disabled={busy !== ""} onChange={(event) => { setRate(event.target.value); setError(""); }} className={`${inputClass} tabular-nums`} />}
        </FormField>
        {store.overrideBasisPoints !== null && (
          <button type="button" disabled={busy !== ""} onClick={() => void saveRate(null)} className={`mt-4 inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-orange-700 hover:text-orange-800 disabled:opacity-60 ${focusRing}`}>{busy === "standard" && spinner} Use the standard {standard}% instead</button>
        )}
      </form>
    </StoreDialog>
  );
}

export function AdminStoreCommissionView() {
  const writable = useAdminAccess().canWrite("settings");
  const {showSuccess} = useSuccessToast();
  const form = useSettingsForm({load, toValues, save, rules: RULES, writable});
  const [requestedPage, setRequestedPage] = useState(1);
  const [editing, setEditing] = useState<CommissionStore | null>(null);
  const topRef = useRef<HTMLElement>(null);
  const {items: stores, setItems, loading, failed, hasMore, loadMore, reload} = useListBatches(useCallback(async (cursor?: string) => {
    const result = await adminWorkspaceClientService.getCommissionSettings(cursor);
    return {items: result.stores, nextCursor: result.nextCursor};
  }, []));
  const current = listPage(stores, requestedPage, PAGE_SIZE);
  const standard = numberToText(form.saved?.defaultStoreCommissionBasisPoints, RATE);
  const typed = String(form.values.rate ?? "");
  const kept = numberProblem(typed, RATE) ? null : Math.round(EXAMPLE_CENTS * textToNumber(typed, RATE) / 10_000);

  const goToPage = async (page: number) => {
    if (page * PAGE_SIZE > stores.length && hasMore && !await loadMore()) return;
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  return (
    <SettingsPage title="Store commission" note="What LIA keeps from what a store sells. Payouts already made don’t change.">
      <SettingsFormBody form={form}>
        <SettingsCard title="Standard rate" note="For every store without its own rate">
          <div className="sm:max-w-xs"><NumberSetting form={form} name="rate" /></div>
          {kept !== null && <p className="rounded-xl bg-orange-50 px-4 py-3 text-sm text-slate-800">On $100 of products, the store gets <strong className="font-semibold">{formatCents(EXAMPLE_CENTS - kept)}</strong> and LIA keeps <strong className="font-semibold">{formatCents(kept)}</strong>.</p>}
        </SettingsCard>
      </SettingsFormBody>

      {form.saved && (
        <section ref={topRef} aria-labelledby="store-rates-heading" className="scroll-mt-20 space-y-3 pt-2 md:scroll-mt-20">
          <h2 id="store-rates-heading" className="text-base font-semibold text-slate-900">Rate for each store</h2>
          {failed && <SettingsLoadProblem message="The stores didn’t load. Check your connection and try again." onRetry={() => void (stores.length > 0 && hasMore ? loadMore() : reload())} />}
          {current.items.length > 0 ? (
            <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
              {current.items.map((store) => (
                <li key={store.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-semibold text-slate-900">{store.name}</span>
                    <span className="mt-0.5 block text-sm text-slate-500">{store.overrideBasisPoints === null ? "Standard rate" : "Its own rate"}</span>
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-slate-900">{store.overrideBasisPoints === null ? standard : numberToText(store.overrideBasisPoints, RATE)}%</span>
                  {writable && <button type="button" aria-label={`Change the rate for ${store.name}`} onClick={() => setEditing(store)} className={`h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}>Change</button>}
                </li>
              ))}
            </ul>
          ) : loading ? <div role="status" aria-label="Loading stores" className="h-40 animate-pulse rounded-2xl bg-slate-200/50" /> : !failed && <p className="rounded-2xl border border-slate-200/80 bg-white px-6 py-10 text-center text-sm text-slate-500">No stores yet.</p>}
          {(stores.length > PAGE_SIZE || (hasMore && stores.length > 0)) && (
            <StorePagination label="Store pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={hasMore ? null : stores.length} hasNext={current.hasNext || hasMore} disabled={loading} onPrevious={() => void goToPage(current.page - 1)} onNext={() => void goToPage(current.page + 1)} />
          )}
        </section>
      )}
      {editing && (
        <StoreRateDialog
          store={editing}
          standard={standard}
          onClose={() => setEditing(null)}
          onSaved={(overrideBasisPoints) => {
            setItems((all) => all.map((store) => store.id === editing.id ? {...store, overrideBasisPoints} : store));
            setEditing(null);
            showSuccess(`Rate saved for ${editing.name}.`);
          }}
        />
      )}
    </SettingsPage>
  );
}
