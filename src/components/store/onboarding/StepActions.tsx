import type {ReactNode} from "react";
import {ArrowLeft, LoaderCircle} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";

interface StepActionsProps {
  /** Fields still to fix. Shown only after the owner tried to continue. */
  missingCount: number;
  error: string | null;
  busy: boolean;
  busyLabel: string;
  onBack?: () => void;
  onNext: () => void;
  children: ReactNode;
}

export function StepActions({missingCount, error, busy, busyLabel, onBack, onNext, children}: StepActionsProps) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
      <div aria-live="polite">
        {error && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {!error && missingCount > 0 && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{missingCount === 1 ? "One thing still needs your attention. It’s marked in red above." : `${missingCount} things still need your attention. They’re marked in red above.`}</p>}
      </div>
      <div className="flex gap-3">
        {onBack && (
          <button type="button" onClick={onBack} disabled={busy} className={`inline-flex h-12 shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}>
            <ArrowLeft aria-hidden="true" className="h-4 w-4" /> <span className="sr-only sm:not-sr-only">Back</span>
          </button>
        )}
        <button type="button" onClick={onNext} disabled={busy} className={`ml-auto inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-orange-600 px-5 font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 sm:flex-none sm:px-7 ${focusRing}`}>
          {busy ? <><LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin motion-reduce:animate-none" /> {busyLabel}</> : children}
        </button>
      </div>
    </div>
  );
}
