"use client";

import {useState} from "react";
import {CalendarClock, LoaderCircle} from "lucide-react";
import {StoreDialog} from "@/components/store/StoreDialog";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {DateInput} from "@/components/ui/DateInput";
import {deletionDateLimits} from "@/utils/accountDeletions";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

interface ApproveDeletionDialogProps {
  name: string;
  /** Shows its own error when this rejects; the caller closes it on success. */
  onConfirm: (date: string) => Promise<void>;
  onClose: () => void;
}

/** Picks the day an account will be deleted. */
export function ApproveDeletionDialog({name, onConfirm, onClose}: ApproveDeletionDialogProps) {
  const [limits] = useState(() => deletionDateLimits());
  const [date, setDate] = useState(limits.usual);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!date || date < limits.first || date > limits.last) {
      setError(`Pick a day from ${formatOrderDateOnly(new Date(`${limits.first}T12:00:00`))} to ${formatOrderDateOnly(new Date(`${limits.last}T12:00:00`))}.`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onConfirm(date);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "This could not be saved. Please try again.");
      setBusy(false);
    }
  };

  return (
    <StoreDialog
      title={`Schedule deletion for ${name}?`}
      icon={<CalendarClock aria-hidden="true" className="h-5 w-5" />}
      closeOnOutsideTap={false}
      onClose={() => { if (!busy) onClose(); }}
      actions={
        <>
          <button type="button" disabled={busy} onClick={onClose} className={`h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}>Cancel</button>
          <button type="button" disabled={busy} onClick={() => void submit()} className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>
            {busy && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Schedule deletion
          </button>
        </>
      }
    >
      <p>LIA emails them the date. You can still keep the account until that day. After that, it can’t be undone.</p>
      <label className="mt-4 block text-sm font-medium text-slate-700">
        Delete the account on
        <DateInput type="date" min={limits.first} max={limits.last} value={date} disabled={busy} onChange={(event) => { setDate(event.target.value); setError(""); }} wrapperClassName="mt-1.5" className={inputClass} />
      </label>
      <p className="mt-1.5 text-xs text-slate-500">30 days is usual. The longest is 90.</p>
      {error && <p role="alert" className="mt-2 font-medium text-red-700">{error}</p>}
    </StoreDialog>
  );
}
