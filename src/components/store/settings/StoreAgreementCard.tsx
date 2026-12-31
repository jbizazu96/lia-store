"use client";

import {useCallback, useEffect, useState} from "react";
import {FileText, LoaderCircle} from "lucide-react";
import {PagedList} from "@/components/store/PagedList";
import {FormCard, focusRing} from "@/components/store/StoreFormFields";
import {useStoreWording} from "@/hooks/useStoreWording";
import {lastStorePage, storeWorkspaceClientService} from "@/services/store/storeWorkspaceClientService";
import type {StoreContractWorkspace} from "@/types/storeContract";
import {formatOrderDateOnly} from "@/utils/orderDisplay";
import {ContractPreviewDialog} from "./ContractPreviewDialog";
import {SettingsLoadError, SettingsLoading} from "./SettingsStates";

/** The signed LIA agreement and commission. Only LIA can change them. */
export function StoreAgreementCard() {
  const wording = useStoreWording();
  const [workspace, setWorkspace] = useState<StoreContractWorkspace | null>(null);
  const [loadError, setLoadError] = useState("");
  const [openError, setOpenError] = useState("");
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{url: string; fileName: string} | null>(null);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      setWorkspace(await storeWorkspaceClientService.getContracts());
    } catch (reason) {
      setLoadError(reason instanceof Error ? reason.message : "Your agreement could not be loaded.");
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      setWorkspace(lastStorePage.contracts());
      void load();
    });
  }, [load]);

  const view = async (contractId: string, fileName: string) => {
    setOpeningId(contractId);
    setOpenError("");
    try {
      const {url} = await storeWorkspaceClientService.getContractPreview(contractId);
      setPreview({url, fileName});
    } catch (reason) {
      setOpenError(reason instanceof Error ? reason.message : "The agreement could not be opened.");
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <FormCard title="LIA agreement" description="Private to you. Only LIA can change it.">
      {loadError ? <SettingsLoadError message={loadError} onRetry={() => void load()} /> : !workspace ? <SettingsLoading label="Loading agreement" rows={2} /> : (
        <>
          <div className="flex items-center justify-between gap-4 rounded-xl bg-orange-50 p-4">
            <div>
              <p className="text-sm font-medium text-orange-900">LIA commission</p>
              <p className="mt-0.5 text-sm text-orange-900/80">{workspace.commission.source === "store_override" ? `Agreed for your ${wording.business}` : "Standard LIA rate"}</p>
            </div>
            <p className="text-3xl font-bold tracking-tight text-orange-700">{(workspace.commission.basisPoints / 100).toFixed(2).replace(/\.00$/, "")}%</p>
          </div>
          {workspace.contracts.length === 0 ? <p className="text-sm text-slate-500">No signed agreement is on file. Contact LIA Support if you expected to see one.</p> : (
            <PagedList label="Agreement pages" items={workspace.contracts}>{(contracts) => <ul className="divide-y divide-slate-100">
              {contracts.map((contract) => (
                <li key={contract.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <FileText aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-400" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{contract.fileName}</p>
                    <p className="text-xs text-slate-500">{contract.uploadedAt ? `Added ${formatOrderDateOnly(new Date(contract.uploadedAt))}` : "On file"}</p>
                  </div>
                  <button type="button" disabled={openingId === contract.id} onClick={() => void view(contract.id, contract.fileName)} className={`inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 ${focusRing}`}>
                    {openingId === contract.id && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} View
                  </button>
                </li>
              ))}
            </ul>}</PagedList>
          )}
          {openError && <p role="alert" className="text-sm font-medium text-red-700">{openError}</p>}
        </>
      )}
      {preview && <ContractPreviewDialog {...preview} onClose={() => setPreview(null)} />}
    </FormCard>
  );
}
