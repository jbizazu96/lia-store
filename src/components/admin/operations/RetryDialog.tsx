"use client";

import {useState} from "react";
import {LoaderCircle, RotateCcw} from "lucide-react";
import {StoreDialog} from "@/components/store/StoreDialog";
import {focusRing} from "@/components/store/StoreFormFields";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";

const NEXT: Record<string, string> = {
  transfer: "LIA will try to send this payout again at its next scheduled run. The usual protection against paying twice still applies.",
  refund: "LIA will try to send this refund again at its next scheduled run. The usual protection against paying twice still applies.",
  email: "LIA will try to send this email again within 15 minutes.",
};

export const canRetry = (type: string) => type in NEXT;

interface RetryDialogProps {
  job: {type: string; id: string};
  onClose: () => void;
  onRetried: (id: string) => void;
}

/** Asks first, then lets LIA try a failed payout, refund or email again. */
export function RetryDialog({job, onClose, onRetried}: RetryDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const retry = async () => {
    setBusy(true);
    setError("");
    try {
      await adminWorkspaceClientService.retryFailedJob(job.type, job.id, "Administrator requested recovery after reviewing the failure.");
      onRetried(job.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "This could not be retried. Please try again.");
      setBusy(false);
    }
  };

  return (
    <StoreDialog
      title="Try this again?"
      icon={<RotateCcw aria-hidden="true" className="h-5 w-5" />}
      onClose={() => { if (!busy) onClose(); }}
      actions={
        <>
          <button data-admin-read-action type="button" disabled={busy} onClick={onClose} className={`inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}>Cancel</button>
          <button data-admin-read-action type="button" disabled={busy} onClick={() => void retry()} className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>
            {busy && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Try again
          </button>
        </>
      }
    >
      <p>{NEXT[job.type]}</p>
      {error && <p role="alert" className="mt-3 font-medium text-red-700">{error}</p>}
    </StoreDialog>
  );
}
