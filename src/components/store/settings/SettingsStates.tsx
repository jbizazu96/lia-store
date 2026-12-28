import {focusRing} from "@/components/store/StoreFormFields";

export function SettingsLoading({label, rows = 3}: {label: string; rows?: number}) {
  return (
    <div role="status" className="animate-pulse space-y-3 motion-reduce:animate-none">
      <span className="sr-only">{label}</span>
      {Array.from({length: rows}, (_, index) => <div key={index} className="h-14 rounded-xl bg-slate-100" />)}
    </div>
  );
}

export function SettingsLoadError({message, onRetry}: {message: string; onRetry: () => void}) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
      <p>{message}</p>
      <button type="button" onClick={onRetry} className={`h-10 rounded-xl bg-white px-4 font-semibold hover:bg-red-100 ${focusRing}`}>Try again</button>
    </div>
  );
}
