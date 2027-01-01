"use client";

import {useEffect, useState, type FormEvent} from "react";
import {Camera, Check} from "lucide-react";
import {StoreDialog} from "@/components/store/StoreDialog";
import {FormField, focusRing, inputClass} from "@/components/store/StoreFormFields";
import {UsStateSelect} from "@/components/ui/UsStateSelect";
import {DateInput} from "@/components/ui/DateInput";
import {auth} from "@/lib/firebase";
import {driverImageService, type DriverImageField} from "@/services/driver/driverImageService";
import {driverWorkspaceClientService} from "@/services/driver/driverWorkspaceClientService";
import type {DriverDocumentStatus} from "@/types/driverWorkspace";
import {documentName} from "@/utils/driverTodos";

type DocumentField = Exclude<DriverImageField, "profile-photo">;

const PHOTOS: Record<string, Array<{field: DocumentField; label: string}>> = {
  "Driver license": [{field: "drivers-license-front", label: "Front"}, {field: "drivers-license-back", label: "Back"}],
  "Vehicle insurance": [{field: "vehicle-insurance", label: "Photo"}],
  "Vehicle registration": [{field: "vehicle-registration", label: "Photo"}],
};
const MAX_BYTES = 10 * 1024 * 1024;

function PhotoPicker({label, file, onPick}: {label: string; file?: File; onPick: (file: File) => void}) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    queueMicrotask(() => setPreview(url));
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <label className="relative flex h-36 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed border-orange-200 bg-orange-50 text-center text-sm font-semibold text-orange-800 focus-within:ring-2 focus-within:ring-orange-500 hover:border-orange-400">
      {file && preview && (
        /* eslint-disable-next-line @next/next/no-img-element -- a photo that is still only on this device */
        <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <span className={`relative flex items-center gap-2 ${file ? "mt-auto mb-2 rounded-full bg-white px-3 py-1.5 text-slate-900 shadow" : "flex-col"}`}>
        {file ? <Check aria-hidden="true" className="h-4 w-4 text-green-700" /> : <Camera aria-hidden="true" className="h-6 w-6" />}
        {label}
      </span>
      <input type="file" aria-label={`Photo: ${label}`} accept="image/jpeg,image/png,image/webp,image/avif" className="absolute inset-0 cursor-pointer opacity-0" onChange={(event) => {const picked = event.target.files?.[0]; if (picked) onPick(picked);}} />
    </label>
  );
}

function tomorrow(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

interface DocumentFormProps {
  document: DriverDocumentStatus;
  onClose: () => void;
  onSent: () => void;
}

/** Sends a new photo of a document. LIA checks it again. */
export function DocumentForm({document, onClose, onSent}: DocumentFormProps) {
  const photos = PHOTOS[document.label] ?? [];
  const isLicense = document.label === "Driver license";
  const isInsurance = document.label === "Vehicle insurance";
  const [files, setFiles] = useState<Partial<Record<DocumentField, File>>>({});
  const [endDate, setEndDate] = useState("");
  const [issuingState, setIssuingState] = useState(document.issuingState ?? "");
  const [provider, setProvider] = useState(document.provider ?? "");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const user = auth.currentUser;
    if (!user) return setError("You are signed out. Sign in and try again.");
    if (photos.some(({field}) => !files[field])) return setError(isLicense ? "Add a photo of the front and of the back." : "Add a photo.");
    if (Object.values(files).some((file) => file.size > MAX_BYTES)) return setError("Each photo must be 10 MB or smaller.");
    setSending(true);
    setError("");
    try {
      await Promise.all(photos.map(({field}) => driverImageService.uploadOriginalImage({driverId: user.uid, field, file: files[field]!})));
      /* The license is one document: one answer covers both sides. */
      await driverWorkspaceClientService.submitDocumentReplacement({
        field: photos[0].field,
        expirationDate: endDate,
        issuingState: isLicense ? issuingState : undefined,
        provider: isInsurance ? provider.trim() : undefined,
      });
      onSent();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "It could not be sent. Please try again.");
      setSending(false);
    }
  };

  return (
    <StoreDialog
      title={`Send your ${documentName(document.label)}`}
      closeOnOutsideTap={false}
      onClose={() => {if (!sending) onClose();}}
      actions={<>
        <button type="button" disabled={sending} onClick={onClose} className={`h-12 rounded-xl border border-slate-200 px-5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 ${focusRing}`}>Cancel</button>
        <button type="submit" form="document-form" disabled={sending} className={`h-12 rounded-xl bg-orange-600 px-5 font-semibold text-white hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>{sending ? "Sending…" : "Send to LIA"}</button>
      </>}
    >
      <form id="document-form" onSubmit={(event) => void send(event)} className="space-y-5">
        <p>Lay it flat in good light, with every corner in the photo.</p>
        <div className="flex gap-3">
          {photos.map(({field, label}) => <PhotoPicker key={field} label={label} file={files[field]} onPick={(file) => {setError(""); setFiles((chosen) => ({...chosen, [field]: file}));}} />)}
        </div>
        {isLicense && (
          <FormField id="issuing-state" label="State on the license">
            {(control) => <UsStateSelect {...control} required value={issuingState} onChange={setIssuingState} className={inputClass} />}
          </FormField>
        )}
        {isInsurance && (
          <FormField id="insurance-provider" label="Insurance company" optional>
            {(control) => <input {...control} value={provider} onChange={(event) => setProvider(event.target.value)} className={inputClass} />}
          </FormField>
        )}
        <FormField id="end-date" label="The day it ends">
          {(control) => <DateInput {...control} required type="date" min={tomorrow()} value={endDate} onChange={(event) => setEndDate(event.target.value)} className={inputClass} />}
        </FormField>
        {error && <p role="alert" className="font-medium text-red-700">{error}</p>}
      </form>
    </StoreDialog>
  );
}
