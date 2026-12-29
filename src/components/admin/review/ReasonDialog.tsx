"use client";

import {useState} from "react";
import {AlertTriangle, LoaderCircle} from "lucide-react";
import {StoreDialog} from "@/components/store/StoreDialog";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";

interface ReasonDialogProps {
  title: string;
  description: string;
  label: string;
  placeholder?: string;
  confirmLabel: string;
  /** Leave out for a rejection or suspension, which is red. */
  tone?: "danger" | "primary";
  /** Shows its own error when this rejects; the caller closes it on success. */
  onConfirm: (reason: string) => Promise<void>;
  onClose: () => void;
}

/** Asks for the reason behind a decision, or a message to send with it. */
export function ReasonDialog({title, description, label, placeholder, confirmLabel, tone = "danger", onConfirm, onClose}: ReasonDialogProps) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (reason.trim().length < 5) {
      setError("Write a few words first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onConfirm(reason.trim());
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "This could not be saved. Please try again.");
      setBusy(false);
    }
  };

  return (
    <StoreDialog
      title={title}
      icon={<AlertTriangle aria-hidden="true" className="h-5 w-5" />}
      closeOnOutsideTap={false}
      onClose={() => { if (!busy) onClose(); }}
      actions={
        <>
          <button type="button" disabled={busy} onClick={onClose} className={`h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}>Cancel</button>
          <button type="button" disabled={busy} onClick={() => void submit()} className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white ${tone === "danger" ? "bg-red-600 hover:bg-red-700" : "bg-orange-600 hover:bg-orange-700"} disabled:opacity-60 ${focusRing}`}>
            {busy && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {confirmLabel}
          </button>
        </>
      }
    >
      <p>{description}</p>
      <label className="mt-4 block text-sm font-medium text-slate-700">
        {label}
        <textarea autoFocus rows={3} maxLength={500} value={reason} disabled={busy} placeholder={placeholder} onChange={(event) => setReason(event.target.value)} className={`${inputClass} mt-1.5 !h-auto py-3 font-normal`} />
      </label>
      {error && <p role="alert" className="mt-2 font-medium text-red-700">{error}</p>}
    </StoreDialog>
  );
}
