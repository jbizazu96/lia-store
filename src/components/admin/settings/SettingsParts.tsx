"use client";

import type {ReactNode} from "react";
import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {SettingsSaveBar} from "@/components/store/settings/SettingsSaveBar";
import {FormCard, FormField, focusRing, inputClass, SwitchField} from "@/components/store/StoreFormFields";
import type {SettingsForm} from "@/hooks/useSettingsForm";
import type {NumberRule} from "@/utils/settingsNumbers";

export const SETTINGS_HREF = "/admin/settings";

interface SettingsPageProps {
  title: string;
  note?: string;
  back?: {href: string; label: string};
  wide?: boolean;
  children: ReactNode;
}

export function SettingsPage({title, note, back = {href: SETTINGS_HREF, label: "Platform settings"}, wide = false, children}: SettingsPageProps) {
  return (
    <div className={`mx-auto space-y-5 ${wide ? "max-w-5xl" : "max-w-3xl"}`}>
      <Link href={back.href} className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 ${focusRing}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> {back.label}
      </Link>
      <header>
        <h1 className="break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{title}</h1>
        {note && <p className="mt-1 text-sm text-slate-500">{note}</p>}
      </header>
      {children}
    </div>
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
        ? !form.failed && <div role="status" aria-label="Loading settings" className="animate-pulse space-y-5"><div className="h-44 rounded-2xl bg-slate-200/50" /><div className="h-44 rounded-2xl bg-slate-200/50" /></div>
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
  return <FormCard title={title} description={note}>{columns ? <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">{children}</div> : children}</FormCard>;
}
