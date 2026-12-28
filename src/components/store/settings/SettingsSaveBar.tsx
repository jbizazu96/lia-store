import {AlertCircle, LoaderCircle} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";

interface SettingsSaveBarProps {
  error: string;
  saving: boolean;
  onDiscard: () => void;
  onSave: () => void;
}

/** Stays at the bottom of the screen while a section has unsaved changes. */
export function SettingsSaveBar({error, saving, onDiscard, onSave}: SettingsSaveBarProps) {
  return (
    <div className="sticky bottom-3 z-30 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg sm:flex-row sm:items-center sm:pl-5">
      <p role="status" className={`min-w-0 text-sm sm:mr-auto ${error ? "flex items-start gap-1.5 font-medium text-red-700" : "text-slate-600"}`}>
        {error ? <><AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> {error}</> : "You have unsaved changes"}
      </p>
      <div className="flex gap-3">
        <button type="button" onClick={onDiscard} disabled={saving} className={`h-11 flex-1 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 sm:flex-none ${focusRing}`}>Discard</button>
        <button type="button" onClick={onSave} disabled={saving} className={`inline-flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 sm:flex-none ${focusRing}`}>
          {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />}{saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
