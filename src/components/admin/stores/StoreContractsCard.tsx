"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import {ExternalLink, FileText, LoaderCircle, Trash2, Upload} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {StoreContractSummary, StoreContractWorkspace} from "@/types/storeContract";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const smallButton = `inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 ${focusRing}`;

function fileSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Signed PDFs, kept exactly as uploaded, and the commission this store pays. */
export function StoreContractsCard({storeId, writable}: {storeId: string; writable: boolean}) {
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [workspace, setWorkspace] = useState<StoreContractWorkspace | null>(null);
  const [preview, setPreview] = useState<{id: string; name: string; url: string} | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setWorkspace(await adminWorkspaceClientService.getStoreContracts(storeId));
    } catch (reason) {
      console.error("Failed to load store contracts:", reason);
      setError("The contracts didn’t load. Refresh the page to try again.");
    }
  }, [storeId]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  const run = async (label: string, failure: string, action: () => Promise<void>) => {
    setBusy(label);
    setError("");
    try {
      await action();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : failure);
    } finally {
      setBusy("");
    }
  };

  const view = (contract: StoreContractSummary) => run(contract.id, "The contract could not be opened.", async () => {
    const {url} = await adminWorkspaceClientService.getStoreContractPreview(storeId, contract.id);
    setPreview({id: contract.id, name: contract.fileName, url});
  });

  const upload = async (files: File[]) => {
    if (files.length === 0) return;
    await run("Uploading…", "The contract could not be uploaded.", async () => {
      try {
        for (const [index, file] of files.entries()) {
          await adminWorkspaceClientService.uploadStoreContract(storeId, file, (percent) => setBusy(`Uploading ${files.length > 1 ? `${index + 1} of ${files.length}, ` : ""}${percent}%`));
        }
        showSuccess(files.length === 1 ? "Contract uploaded." : "Contracts uploaded.");
      } finally {
        /* Files before a failed one are already saved. */
        await load();
      }
    });
    if (fileRef.current) fileRef.current.value = "";
  };

  const remove = async (contract: StoreContractSummary) => {
    if (!await confirm({title: "Remove this contract?", message: `“${contract.fileName}” will be permanently removed, and the store will lose its copy too.`, confirmLabel: "Remove", cancelLabel: "Keep contract", destructive: true})) return;
    await run(contract.id, "The contract could not be removed.", async () => {
      await adminWorkspaceClientService.deleteStoreContract(storeId, contract.id);
      setPreview((current) => current?.id === contract.id ? null : current);
      await load();
      showSuccess("Contract removed.");
    });
  };

  return (
    <section aria-labelledby="contracts-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <h2 id="contracts-heading" className="text-base font-semibold text-slate-900">Signed contracts</h2>
          <p className="mt-0.5 text-sm text-slate-500">Private PDFs that only LIA and the store owner can open</p>
        </div>
        {writable && (
          <>
            <input ref={fileRef} type="file" accept="application/pdf,.pdf" multiple hidden onChange={(event) => void upload(Array.from(event.target.files ?? []))} />
            <button type="button" disabled={busy !== "" || !workspace} onClick={() => fileRef.current?.click()} className={smallButton}>
              {busy.startsWith("Uploading") ? <><LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> {busy}</> : <><Upload aria-hidden="true" className="h-4 w-4" /> Upload PDF</>}
            </button>
          </>
        )}
      </div>

      {workspace ? (
        <>
          {workspace.contracts.length === 0 ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No contracts yet.{writable && " You can upload up to 20 PDFs, 10 MB each."}</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {workspace.contracts.map((contract) => (
                <li key={contract.id} className="flex flex-wrap items-center gap-3 py-3">
                  <FileText aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-400" />
                  <span className="min-w-0 flex-1 basis-40">
                    <span className="block break-words text-sm font-medium text-slate-900">{contract.fileName}</span>
                    <span className="block text-xs text-slate-500">{fileSize(contract.sizeBytes)}{contract.uploadedAt && ` · ${formatOrderDateOnly(new Date(contract.uploadedAt))}`}</span>
                  </span>
                  <button data-admin-read-action type="button" disabled={busy !== ""} onClick={() => void view(contract)} className={smallButton}>{busy === contract.id && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} View</button>
                  {writable && <button type="button" disabled={busy !== ""} onClick={() => void remove(contract)} aria-label={`Remove ${contract.fileName}`} className={`flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50 ${focusRing}`}><Trash2 aria-hidden="true" className="h-4 w-4" /></button>}
                </li>
              ))}
            </ul>
          )}
          {preview && (
            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-2.5">
                <p className="min-w-0 truncate text-sm font-medium text-slate-900">{preview.name}</p>
                <a href={preview.url} target="_blank" rel="noreferrer" className={`inline-flex shrink-0 items-center gap-1 rounded text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>Open <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" /></a>
              </div>
              <iframe src={preview.url} title={preview.name} className="h-96 w-full bg-white" />
            </div>
          )}
          <p className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-600">
            LIA’s commission is <strong className="font-semibold text-slate-900">{Number((workspace.commission.basisPoints / 100).toFixed(2))}%</strong>, {workspace.commission.source === "store_override" ? "set just for this store" : "the standard rate"}.
          </p>
        </>
      ) : !error && <div role="status" aria-label="Loading contracts" className="mt-4 h-16 animate-pulse rounded-xl bg-slate-100" />}
      {error && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{error}</p>}
    </section>
  );
}
