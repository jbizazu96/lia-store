"use client";

import type {ReactNode} from "react";
import {Check, Minus} from "lucide-react";
import {AdminFormCard} from "@/components/admin/AdminFormCard";
import {BackLink} from "@/components/admin/BackLink";
import {requestCardClass} from "@/components/admin/requests/RequestParts";
import {SettingsSaveBar} from "@/components/store/settings/SettingsSaveBar";
import {FormField, focusRing, inputClass, SwitchField} from "@/components/store/StoreFormFields";
import type {SettingsForm} from "@/hooks/useSettingsForm";
import {formatCents} from "@/utils/adminPrices";
import type {NumberRule} from "@/utils/settingsNumbers";

export const SETTINGS_HREF = "/settings";

interface SettingsPageProps {
  title: string;
  note?: string;
  back?: {href: string; label: string};
  /** What the settings mean, in a card beside them that stays in view. */
  aside?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}

export function SettingsPage({title, note, back = {href: SETTINGS_HREF, label: "Platform settings"}, aside, wide = false, children}: SettingsPageProps) {
  return (
    <div className={`mx-auto space-y-5 ${aside ? "max-w-6xl" : wide ? "max-w-5xl" : "max-w-3xl"}`}>
      <BackLink {...back} />
      <header>
        <h1 className="break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{title}</h1>
        {note && <p className="mt-1 text-sm text-slate-600">{note}</p>}
      </header>
      {aside ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="min-w-0 lg:sticky lg:top-20 lg:order-last">{aside}</div>
          <div className="min-w-0 space-y-5">{children}</div>
        </div>
      ) : children}
    </div>
  );
}

/** The card beside a form. It follows what is typed, also before it is saved. */
export function MeaningCard({title, note, children}: {title: string; note?: string; children: ReactNode}) {
  return (
    <section aria-labelledby="meaning-heading" className={`p-5 sm:p-6 ${requestCardClass}`}>
      <h2 id="meaning-heading" className="text-lg font-semibold text-slate-900">{title}</h2>
      {note && <p className="mt-0.5 text-sm text-slate-600">{note}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** How an amount is shared between someone and LIA. Null while the number isn't right. */
export function MoneySplit({totalCents, keptCents, who}: {totalCents: number; keptCents: number | null; who: string}) {
  if (keptCents === null) return <p className="text-sm text-slate-700">Type a rate to see what each one gets.</p>;
  const share = 100 - keptCents / totalCents * 100;
  return (
    <>
      <div aria-hidden="true" className="flex h-5 gap-0.5 overflow-hidden rounded-full">
        <span className="bg-orange-600 transition-[width] motion-reduce:transition-none" style={{width: `${share}%`}} />
        <span className="flex-1 bg-slate-300" />
      </div>
      <dl className="mt-4 space-y-2.5">
        {[{name: who, cents: totalCents - keptCents, color: "bg-orange-600"}, {name: "LIA", cents: keptCents, color: "bg-slate-300"}].map(({name, cents, color}) => (
          <div key={name} className="flex items-center gap-2.5">
            <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full ${color}`} />
            <dt className="flex-1 text-sm text-slate-700">{name}</dt>
            <dd className="text-lg font-bold tabular-nums text-slate-900">{formatCents(cents)}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** What someone needs, with what was turned off crossed out. */
export function NeedList({needs}: {needs: {label: string; on: boolean}[]}) {
  return (
    <ul className="space-y-2.5">
      {needs.map(({label, on}) => (
        <li key={label} className={`flex items-start gap-2.5 text-sm ${on ? "font-medium text-slate-900" : "text-slate-500"}`}>
          <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${on ? "bg-orange-600 text-white" : "bg-slate-200 text-slate-500"}`}>{on ? <Check className="h-3 w-3" strokeWidth={3.5} /> : <Minus className="h-3 w-3" strokeWidth={3} />}</span>
          <span>{label}{!on && " (not asked)"}</span>
        </li>
      ))}
    </ul>
  );
}

export function SettingsLoadProblem({message, onRetry}: {message: string; onRetry: () => void}) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
      <p className="text-sm font-medium text-red-800">{message}</p>
      <button data-admin-read-action type="button" onClick={onRetry} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
    </div>
  );
}

/** The fields once they have loaded, and a bar to save them once something changed. */
export function SettingsFormBody({form, children}: {form: SettingsForm; children: ReactNode}) {
  return (
    <>
      {form.failed && <SettingsLoadProblem message={form.saved === null ? "These settings didn’t load. Check your connection and try again." : "This page couldn’t refresh, so it may be out of date."} onRetry={() => void form.reload()} />}
      {form.saved === null
        ? !form.failed && <div role="status" aria-label="Loading settings" className="animate-pulse space-y-5"><div className="h-44 rounded-3xl bg-slate-200/50" /><div className="h-44 rounded-3xl bg-slate-200/50" /></div>
        : (
          <form noValidate onSubmit={(event) => { event.preventDefault(); if (form.changed) void form.submit(); }} className="space-y-5">
            <fieldset disabled={!form.writable || form.saving} className="min-w-0 space-y-5">{children}</fieldset>
            {form.changed && <SettingsSaveBar error={form.error} saving={form.saving} onDiscard={form.discard} onSave={() => void form.submit()} />}
            {/* Lets Enter save from any field. */}
            <button type="submit" tabIndex={-1} aria-hidden="true" className="sr-only">Save</button>
          </form>
        )}
    </>
  );
}

const SUFFIX: Record<NumberRule["kind"], string> = {money: "", percent: "%", basisPoints: "%", miles: "miles", minutes: "minutes", days: "days", years: "years", orders: "orders"};

export function NumberSetting({form, name, hint}: {form: SettingsForm; name: string; hint?: string}) {
  const rule = form.rules[name];
  const isMoney = rule.kind === "money";
  return (
    <FormField id={`setting-${name}`} label={rule.label} hint={hint} error={form.errors[name]}>
      {(control) => (
        <span className="relative block">
          {isMoney && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-slate-500">$</span>}
          <input {...control} inputMode={["money", "percent", "basisPoints"].includes(rule.kind) ? "decimal" : "numeric"} autoComplete="off" value={String(form.values[name] ?? "")} onChange={(event) => form.set(name, event.target.value)} className={`${inputClass} tabular-nums ${isMoney ? "pl-7" : "pr-20"}`} />
          {!isMoney && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm text-slate-500">{SUFFIX[rule.kind]}</span>}
        </span>
      )}
    </FormField>
  );
}

export function SwitchSetting({form, name, label, note}: {form: SettingsForm; name: string; label: string; note: string}) {
  return <SwitchField label={label} description={note} checked={form.values[name] === true} onChange={(checked) => form.set(name, checked)} />;
}

export function SettingsCard({title, note, columns = false, children}: {title: string; note?: string; columns?: boolean; children: ReactNode}) {
  return <AdminFormCard title={title} description={note}>{columns ? <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">{children}</div> : children}</AdminFormCard>;
}
