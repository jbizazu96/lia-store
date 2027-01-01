import type {ReactNode} from "react";
import {LoaderCircle, Search, type LucideIcon} from "lucide-react";
import {requestCardClass} from "@/components/admin/requests/RequestParts";
import {StoreDialog} from "@/components/store/StoreDialog";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import type {StoreKind} from "@/config/storeKinds";

export const primaryButton = `inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`;
export const secondaryButton = `inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 ${focusRing}`;
export const iconButton = `flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors disabled:opacity-50 ${focusRing}`;
export const listClass = "divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white";

export const KIND_BADGE: Record<StoreKind, {label: string; color: string}> = {
  grocery: {label: "Grocery", color: "bg-sky-100 text-sky-800"},
  restaurant: {label: "Restaurant", color: "bg-orange-100 text-orange-800"},
};

export function Badge({color, children}: {color: string; children: ReactNode}) {
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>{children}</span>;
}

export function Spinner() {
  return <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />;
}

export function SearchBox({label, placeholder, value, onChange}: {label: string; placeholder: string; value: string; onChange: (value: string) => void}) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className={`${inputClass} pl-10`} />
    </label>
  );
}

export function LoadProblem({message, onRetry}: {message: string; onRetry: () => void}) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
      <p className="text-sm font-medium text-red-800">{message}</p>
      <button data-admin-read-action type="button" onClick={onRetry} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
    </div>
  );
}

export function ListSkeleton({label}: {label: string}) {
  return (
    <div role="status" aria-label={label} className="animate-pulse divide-y divide-slate-100 rounded-3xl border border-slate-200/80 bg-white">
      {Array.from({length: 5}, (_, index) => (
        <div key={index} className="flex items-center gap-4 px-5 py-5"><span className="h-11 w-11 rounded-xl bg-slate-100" /><span className="h-4 w-1/2 rounded bg-slate-100" /></div>
      ))}
    </div>
  );
}

export function EmptyList({icon: Icon, title, note}: {icon: LucideIcon; title: string; note: string}) {
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white px-6 py-14 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Icon aria-hidden="true" className="h-7 w-7" /></span>
      <h2 className="mt-4 text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-600">{note}</p>
    </div>
  );
}

/** A pop-up form. Errors show inside it, next to the buttons. */
export function FormDialog({title, saving, error, saveLabel, onSubmit, onClose, children}: {
  title: string;
  saving: boolean;
  error: string;
  saveLabel: string;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const close = () => { if (!saving) onClose(); };
  return (
    <StoreDialog
      title={title}
      closeOnOutsideTap={false}
      onClose={close}
      actions={
        <>
          <button type="button" disabled={saving} onClick={close} className={secondaryButton}>Cancel</button>
          <button type="submit" form="catalog-dialog-form" disabled={saving} className={primaryButton}>{saving && <Spinner />} {saveLabel}</button>
        </>
      }
    >
      <form id="catalog-dialog-form" noValidate onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
        <fieldset disabled={saving} className="mt-4 min-w-0 space-y-5">{children}</fieldset>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 font-medium text-red-800">{error}</p>}
      </form>
    </StoreDialog>
  );
}

/** Something LIA can do for the whole catalog, below the list. */
export function CatalogHelp({id, title, text, button, busyButton, busy, disabled, onClick, children}: {
  id: string;
  title: string;
  text: string;
  button: string;
  busyButton: string;
  busy: boolean;
  disabled: boolean;
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={`p-5 sm:p-6 ${requestCardClass}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 id={id} className="text-lg font-semibold text-slate-900">{title}</h2>
          <p className="mt-0.5 text-sm text-slate-600">{text}</p>
        </div>
        <button type="button" disabled={busy || disabled} onClick={onClick} className={`${secondaryButton} shrink-0`}>{busy && <Spinner />} {busy ? busyButton : button}</button>
      </div>
      {children}
    </section>
  );
}
